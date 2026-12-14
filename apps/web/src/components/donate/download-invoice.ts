import { formatUsd } from "@cmp/shared/donations/config";
import type { DonorDonation } from "@/content/donation-view";
import { siteConfig } from "@/config/site";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

function safe(value: string): string {
  return value.replace(/[\r\n\t]+/g, " ");
}

function ascii(value: string): string {
  return value.replace(/[^\x20-\x7E]/g, "?");
}

/** Generate a real PDF invoice/receipt in the browser; payment status is already verified by the API. */
export async function downloadInvoice(
  donation: DonorDonation,
  t: Dictionary["donation"],
  locale: Locale,
): Promise<void> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  type Font = Awaited<ReturnType<typeof PDFDocument.prototype.embedFont>>;

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const amount = formatUsd(
    donation.amountMinor,
    donation.currency,
    intlLocales[locale],
  );
  const receiptNumber = `R-${String(donation.receiptNumber).padStart(6, "0")}`;
  const purpose =
    t.purposes[donation.purpose as keyof typeof t.purposes] ?? donation.purpose;
  const paidDate = formatDate(
    donation.confirmedAt ?? donation.createdAt,
    locale,
  );

  // Values mirror existing CMP `brand`, `sand`, `sky`, `ink`, `accent`, and white tokens.
  const brand = rgb(0.024, 0.149, 0.29);
  const sand = rgb(0.98, 0.98, 0.98);
  const sky = rgb(0.918, 0.949, 0.988);
  const white = rgb(1, 1, 1);
  const paper = rgb(1, 1, 1);
  const inkColor = rgb(0.024, 0.149, 0.29);
  const muted = rgb(0.267, 0.314, 0.396);
  const line = rgb(0.898, 0.906, 0.922);
  const accent = rgb(0.651, 0.345, 0);

  const printable = (
    value: string,
    size: number,
    useFont: Font = font,
  ): string => {
    try {
      useFont.widthOfTextAtSize(value, size);
      return value;
    } catch {
      return ascii(value);
    }
  };

  const draw = (
    value: string,
    x: number,
    y: number,
    size = 10,
    strong = false,
    color = inkColor,
  ) => {
    const selectedFont = strong ? bold : font;
    try {
      page.drawText(printable(value, size, selectedFont), {
        x,
        y,
        size,
        font: selectedFont,
        color,
      });
    } catch {
      page.drawText(ascii(value), { x, y, size, font: selectedFont, color });
    }
  };

  const wrap = (
    value: string,
    size: number,
    maxWidth: number,
    strong = false,
  ): string[] => {
    const selectedFont = strong ? bold : font;
    const words = printable(safe(value), size, selectedFont)
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const lines: string[] = [];
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (selectedFont.widthOfTextAtSize(candidate, size) <= maxWidth)
        current = candidate;
      else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines.length ? lines : [""];
  };

  let y = PAGE_HEIGHT - MARGIN;

  // Warm page, clean border, header, logo and brand accent.
  page.drawRectangle({
    x: 0,
    y: 0,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    color: sand,
  });
  page.drawRectangle({
    x: MARGIN / 2,
    y: MARGIN / 2,
    width: PAGE_WIDTH - MARGIN,
    height: PAGE_HEIGHT - MARGIN,
    borderColor: line,
    borderWidth: 1,
    color: paper,
  });
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 124,
    width: PAGE_WIDTH,
    height: 124,
    color: white,
  });
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - 128,
    width: PAGE_WIDTH,
    height: 4,
    color: brand,
  });

  try {
    const logoPath = siteConfig.logo.startsWith("http")
      ? siteConfig.logo
      : `${window.location.origin}${siteConfig.logo}`;
    const logoResponse = await fetch(logoPath);
    if (logoResponse.ok) {
      const logo = await pdf.embedPng(await logoResponse.arrayBuffer());
      const scaled = logo.scaleToFit(150, 50);
      page.drawImage(logo, {
        x: MARGIN,
        y: PAGE_HEIGHT - MARGIN - scaled.height + 10,
        width: scaled.width,
        height: scaled.height,
      });
    }
  } catch {
    // Keep invoice generation available if an optional logo request fails; bundled logo normally succeeds.
  }

  const rightX = PAGE_WIDTH - MARGIN - 190;
  draw(siteConfig.url, rightX, PAGE_HEIGHT - 54, 9, false, muted);
  draw(siteConfig.charityNote, rightX, PAGE_HEIGHT - 72, 8, false, muted);
  draw(siteConfig.email, rightX, PAGE_HEIGHT - 88, 8, false, muted);

  y = PAGE_HEIGHT - 156;
  draw(t.receipt.title, MARGIN, y, 23, true, brand);
  y -= 22;
  draw(t.status.paymentReceived, MARGIN, y, 11, true, muted);
  y -= 30;

  // Amount panel.
  const amountPanelHeight = 82;
  page.drawRectangle({
    x: MARGIN,
    y: y - amountPanelHeight + 12,
    width: CONTENT_WIDTH,
    height: amountPanelHeight,
    color: sky,
    borderColor: line,
    borderWidth: 1,
  });
  page.drawRectangle({
    x: MARGIN,
    y: y - amountPanelHeight + 12,
    width: 5,
    height: amountPanelHeight,
    color: brand,
  });
  draw(t.receipt.amount, MARGIN + 18, y - 4, 9, true, muted);
  draw(amount, MARGIN + 18, y - 36, 25, true, brand);
  draw(t.receipt.currency, PAGE_WIDTH - MARGIN - 150, y - 4, 9, true, muted);
  draw(
    donation.currency,
    PAGE_WIDTH - MARGIN - 150,
    y - 30,
    14,
    true,
    inkColor,
  );
  draw(
    `${t.receipt.number}: ${receiptNumber}`,
    PAGE_WIDTH - MARGIN - 150,
    y - 52,
    8,
    false,
    muted,
  );
  y -= amountPanelHeight + 18;

  const row = (label: string, value: string) => {
    y -= 12;
    page.drawLine({
      start: { x: MARGIN, y: y + 8 },
      end: { x: PAGE_WIDTH - MARGIN, y: y + 8 },
      thickness: 0.5,
      color: line,
    });
    y -= 12;
    draw(label, MARGIN, y, 9, true, muted);
    const valueX = 225;
    const lines = wrap(value || "—", 10, PAGE_WIDTH - MARGIN - valueX);
    for (const [index, text] of lines.entries())
      draw(text, valueX, y - index * 13, 10, false, inkColor);
    y -= Math.max(0, lines.length - 1) * 13 + 8;
  };

  row(t.receipt.date, paidDate);
  row(t.receipt.donor, donation.donorName ?? "—");
  row(t.receipt.method, t.methods[donation.method]);
  row(t.receipt.purpose, purpose);
  row(t.receipt.frequency, t.frequencies[donation.frequency]);
  row(t.receipt.reference, donation.reference);
  row(t.receipt.number, receiptNumber);

  y -= 24;
  draw(t.receipt.noGoods, MARGIN, y, 9, false, muted);
  y -= 15;
  draw(t.receipt.thanks, MARGIN, y, 10, false, inkColor);
  if (donation.isTest) {
    y -= 20;
    draw(t.status.testNotice, MARGIN, y, 9, true, accent);
  }

  const footerY = MARGIN + 30;
  page.drawLine({
    start: { x: MARGIN, y: footerY + 18 },
    end: { x: PAGE_WIDTH - MARGIN, y: footerY + 18 },
    thickness: 0.5,
    color: line,
  });
  draw(siteConfig.name, MARGIN, footerY, 8, true, brand);
  draw(siteConfig.charityNote, MARGIN, footerY - 12, 7, false, muted);
  draw(
    `${siteConfig.url} · Page 1 of 1`,
    PAGE_WIDTH - MARGIN - 150,
    footerY,
    8,
    false,
    muted,
  );

  const bytes = await pdf.save();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const url = URL.createObjectURL(
    new Blob([copy.buffer], { type: "application/pdf" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${donation.reference}-invoice.pdf`;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
