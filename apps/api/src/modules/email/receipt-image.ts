import path from "node:path";
import sharp, { type OverlayOptions } from "sharp";
import type { ReceiptContent } from "./receipt-content";

const WIDTH = 1126;
const HEIGHT = 1402;
const LEFT = 83;
const RIGHT = 1038;
const INK = "#111111";

/** The API runs from apps/api in development and /app in production; assets sit beside both. */
const asset = (name: string) => path.resolve(process.cwd(), "assets", name);

type Style = { size: number; bold?: boolean; color?: string; maxWidth: number };
type Drawn = { input: Buffer; width: number; height: number };

const escapeMarkup = (text: string) => text.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

/** Text rendered at twice the size (for smooth edges), as a coverage mask. */
function textMask(markup: string, size: number) {
  return sharp({ text: { text: markup, font: `Geist ${size * 2}`, fontfile: asset("Geist-Regular.ttf"), dpi: 72, rgba: true } }).extractChannel("alpha");
}

type Mask = { data: Buffer; width: number; height: number };

/** Keeps the columns that have ink, so lines align exactly on their first letter. */
async function trimSides({ data, width, height }: Mask): Promise<Mask> {
  const inked = (x: number) => Array.from({ length: height }, (_, y) => data[y * width + x]).some((value) => value > 0);
  const columns = Array.from({ length: width }, (_, x) => x).filter(inked);
  const left = columns[0];
  const size = { width: columns[columns.length - 1] - left + 1, height };
  const trimmed = await sharp(data, { raw: { width, height, channels: 1 } }).extract({ left, top: 0, ...size }).extractChannel(0).raw().toBuffer();
  return { data: trimmed, ...size };
}

/**
 * The letters of one line. A "|" is drawn at both ends and cut off again, so every line has the same
 * height and baseline whether or not its letters go above or below the others, and none is clipped.
 */
async function lineMask(text: string, size: number): Promise<Mask> {
  const [bar, line] = await Promise.all([
    textMask("|", size).raw().toBuffer({ resolveWithObject: true }),
    textMask(`|  ${escapeMarkup(text)}  |`, size).raw().toBuffer({ resolveWithObject: true }),
  ]);
  const cut = bar.info.width + 2;
  const { width, height } = line.info;
  const inner = await sharp(line.data, { raw: { width, height, channels: 1 } }).extract({ left: cut, top: 0, width: width - 2 * cut, height }).extractChannel(0).raw().toBuffer();
  return trimSides({ data: inner, width: width - 2 * cut, height });
}

/** One line of text as an image, shrunk if it is wider than its column. */
async function drawText(text: string, { size, bold, color = INK, maxWidth }: Style): Promise<Drawn> {
  const letters = await lineMask(text, size);
  let mask = sharp(letters.data, { raw: { width: letters.width, height: letters.height, channels: 1 } });
  // Only the regular weight is bundled: thickening its strokes gives the bold.
  if (bold) mask = sharp(await mask.extend({ left: 2, right: 2, top: 2, bottom: 2, background: "black" }).png().toBuffer()).erode(size > 40 ? 2 : 1);
  const full = await mask.png().toBuffer({ resolveWithObject: true });
  const width = Math.min(Math.round(full.info.width / 2), maxWidth);
  const height = Math.round((full.info.height * width) / full.info.width);
  const alpha = await sharp(full.data).resize(width, height, { fit: "fill" }).extractChannel(0).raw().toBuffer();
  const input = await sharp({ create: { width, height, channels: 3, background: color } })
    .joinChannel(alpha, { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();
  return { input, width, height };
}

/** Places a line by its vertical centre: left-aligned at `x`, or centred on the page. */
async function textAt(text: string, style: Style, centerY: number, x: number | "center"): Promise<OverlayOptions> {
  const drawn = await drawText(text, style);
  const left = x === "center" ? Math.round((WIDTH - drawn.width) / 2) : x;
  return { input: drawn.input, left, top: Math.round(centerY - drawn.height / 2) };
}

const rule = (top: number): OverlayOptions => ({ input: { create: { width: RIGHT - LEFT, height: 3, channels: 3, background: INK } }, left: LEFT, top });

async function logo(): Promise<OverlayOptions> {
  const { data, info } = await sharp(asset("cmpi-logo.png")).resize({ width: 450 }).png().toBuffer({ resolveWithObject: true });
  return { input: data, left: Math.round((WIDTH - info.width) / 2), top: 46 };
}

function body(content: ReceiptContent): Array<Promise<OverlayOptions>> {
  const rowY = (index: number) => 362 + index * 61.5;
  return [
    textAt(content.title, { size: 48, bold: true, maxWidth: RIGHT - LEFT }, 222, "center"),
    ...content.rows.flatMap(([label, value], index) => [
      textAt(label, { size: 33, maxWidth: 405 }, rowY(index), 98),
      textAt(value, { size: 33, maxWidth: RIGHT - 521 }, rowY(index), 521),
    ]),
    textAt(content.total[0], { size: 34, bold: true, maxWidth: 405 }, 906, 98),
    textAt(content.total[1], { size: 34, bold: true, maxWidth: RIGHT - 521 }, 906, 521),
    ...content.notes.map((note, index) => textAt(note, { size: 29, maxWidth: RIGHT - LEFT }, 1022 + index * 51, LEFT)),
  ];
}

function footer(test: boolean): Array<Promise<OverlayOptions>> {
  const line: Style = { size: 29, maxWidth: RIGHT - LEFT };
  return [
    textAt("Comfort My People International", { ...line, size: 31, bold: true }, 1185, "center"),
    textAt("US 501(c)(3) public charity | EIN 83-1544513", line, 1232, "center"),
    textAt("comfortmypeople.org | info@mail.comfortmypeople.org", line, 1275, "center"),
    ...(test ? [textAt("TEST PAYMENT: NO MONEY WAS MOVED", { ...line, bold: true, color: "#c94f0a" }, 1345, "center")] : []),
  ];
}

/** The receipt as a PNG: a picture, so it looks the same in every mail app and when downloaded. */
export async function receiptImage(content: ReceiptContent): Promise<Buffer> {
  // Read by the text renderer on first use: use the bundled font on every system (macOS would otherwise
  // pick its own), and do not log errors on servers that have no font configuration.
  process.env.PANGOCAIRO_BACKEND = "fontconfig";
  process.env.FONTCONFIG_FILE ??= asset("fonts.conf");
  const layers = await Promise.all([logo(), ...body(content), ...footer(content.test)]);
  return sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#ffffff" } })
    .composite([...layers, rule(297), rule(857), rule(953)])
    .png()
    .toBuffer();
}
