// Builds the handover PDFs from the Markdown volumes. Run from anywhere:
//   node docs/handover/pdf-build/build-pdfs.mjs
// Needs: marked and puppeteer-core (npm i --no-save marked puppeteer-core), and Google Chrome.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(process.env.PDF_TOOLS ? path.join(process.env.PDF_TOOLS, "x.js") : import.meta.url);
const { marked } = require("marked");
const puppeteer = require("puppeteer-core");

const here = path.dirname(fileURLToPath(import.meta.url));
const handover = path.resolve(here, "..");
const outDir = path.join(handover, "pdf");
fs.mkdirSync(outDir, { recursive: true });
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const volumes = [
  { file: "01-system-documentation.md", out: "01-System-Documentation", title: "System Documentation", vol: "Volume 1", sub: "Architecture, data model, security, configuration and quality" },
  { file: "02-user-manual.md", out: "02-User-Manual", title: "User Manual", vol: "Volume 2", sub: "Website, sponsor portal and staff dashboard — with screenshots", pageBreakH2: true },
  { file: "03-installation-deployment-operations.md", out: "03-Installation-Deployment-Operations", title: "Installation, Deployment and Operations", vol: "Volume 3", sub: "Run it, deploy it, back it up, keep it healthy" },
  { file: "04-handover-register.md", out: "04-Handover-Register", title: "Handover Register", vol: "Volume 4", sub: "Deliverables, accounts, open decisions, training and sign-off" },
  { file: "05-api-reference.md", out: "05-API-Reference", title: "API Reference", vol: "Volume 5", sub: "Every endpoint, who may call it" },
  { file: "verification-checklist.md", out: "06-Verification-Checklist", title: "Verification Checklist", vol: "Appendix", sub: "Acceptance testing before sign-off" },
];

const css = `
@page { size: A4; margin: 18mm 16mm 20mm 16mm; }
* { box-sizing: border-box; }
body { font: 10.2pt/1.5 -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif; color: #1e293b; margin: 0; }
h1 { font-size: 24pt; color: #0b2a4f; border-bottom: 3px solid #f58220; padding-bottom: 6px; margin: 0 0 14px; }
h2 { font-size: 16pt; color: #0b2a4f; margin: 26px 0 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; break-after: avoid; }
h3 { font-size: 12.5pt; color: #0b2a4f; margin: 18px 0 6px; break-after: avoid; }
h4 { font-size: 11pt; margin: 14px 0 4px; break-after: avoid; }
p, li { orphans: 3; widows: 3; }
a { color: #1d4ed8; text-decoration: none; }
code { font: 9pt "SF Mono", Menlo, Consolas, monospace; background: #f1f5f9; padding: 1px 4px; border-radius: 3px; overflow-wrap: break-word; }
pre { background: #0f172a; color: #e2e8f0; padding: 10px 12px; border-radius: 6px; font-size: 8.6pt; line-height: 1.4; white-space: pre-wrap; word-break: break-word; break-inside: avoid; }
pre code { background: none; color: inherit; padding: 0; font-size: inherit; }
table { border-collapse: collapse; width: 100%; margin: 10px 0 14px; font-size: 9pt; break-inside: auto; }
tr { break-inside: avoid; }
th { background: #0b2a4f; color: #fff; text-align: left; padding: 5px 7px; font-weight: 600; }
td { border: 1px solid #cbd5e1; padding: 4px 7px; vertical-align: top; overflow-wrap: break-word; }
tbody tr:nth-child(even) td { background: #f8fafc; }
blockquote { margin: 10px 0; padding: 8px 12px; background: #fff7ed; border-left: 4px solid #f58220; color: #431407; }
blockquote p { margin: 4px 0; }
img { max-width: 100%; display: block; margin: 10px auto 4px; border: 1px solid #cbd5e1; border-radius: 4px; }
img[src$=".svg"] { border: none; }
img[alt*="phone" i], img[alt*="Phone" i] { max-width: 58%; }
p > img:only-child + em, p > em:only-child { display: block; text-align: center; color: #64748b; }
hr { border: none; border-top: 1px solid #e2e8f0; margin: 18px 0; }
.cover { height: 255mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; border-left: 10px solid #f58220; padding-left: 22px; }
.cover .vol { color: #f58220; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; font-size: 11pt; }
.cover h1 { font-size: 34pt; border: none; line-height: 1.1; margin: 8px 0 12px; padding: 0; }
.cover .sub { font-size: 13pt; color: #475569; max-width: 130mm; }
.cover .meta { margin-top: 40mm; font-size: 10pt; color: #475569; line-height: 1.7; }
.cover .org { font-weight: 700; color: #0b2a4f; font-size: 12pt; }
.toc { page-break-after: always; }
.toc h2 { border: none; }
.toc ol { list-style: none; padding: 0; margin: 0; font-size: 10.5pt; line-height: 1.9; }
.toc li a { color: #0b2a4f; }
.part { break-before: page; }
.volume-start { break-before: page; }
`;

function render(md, { pageBreakH2 }) {
  const slugs = new Map();
  const renderer = new marked.Renderer();
  const toc = [];
  renderer.heading = function ({ tokens, depth }) {
    const text = this.parser.parseInline(tokens);
    const plain = text.replace(/<[^>]+>/g, "");
    let id = plain.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
    const n = slugs.get(id) ?? 0; slugs.set(id, n + 1); if (n) id += "-" + n;
    if (depth === 2) toc.push({ id, text: plain });
    const cls = depth === 2 && pageBreakH2 && toc.length > 1 ? ' class="part"' : "";
    return `<h${depth} id="${id}"${cls}>${text}</h${depth}>\n`;
  };
  const body = marked.parse(md, { renderer, gfm: true, breaks: false });
  return { body, toc };
}

function tocHtml(toc) {
  const items = toc.filter((t) => !/^contents$/i.test(t.text)).map((t) => `<li><a href="#${t.id}">${t.text}</a></li>`).join("");
  return `<section class="toc"><h2>Contents</h2><ol>${items}</ol></section>`;
}

function cover(v) {
  return `<section class="cover"><div class="vol">${v.vol}</div><h1>${v.title}</h1><div class="sub">${v.sub}</div>
  <div class="meta"><div class="org">CMP Ministries Platform</div>Comfort My People Ministries, Rwanda<br>Handover pack · ${today}</div></section>`;
}

function stripLeadingH1(md) { return md.replace(/^# .*\n+/, ""); }

function page(inner, title) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>${inner}</body></html>`;
}

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--allow-file-access-from-files"] });
async function toPdf(html, name, footerLabel) {
  const tmp = path.join(handover, `.build-${name}.html`);
  fs.writeFileSync(tmp, html);
  const p = await browser.newPage();
  await p.goto(pathToFileURL(tmp).href, { waitUntil: "networkidle0", timeout: 120000 });
  await p.pdf({
    path: path.join(outDir, name + ".pdf"), format: "A4", printBackground: true, outline: true, tagged: true,
    displayHeaderFooter: true, margin: { top: "18mm", bottom: "20mm", left: "16mm", right: "16mm" },
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="width:100%;font:8pt Helvetica,Arial;color:#64748b;padding:0 16mm;display:flex;justify-content:space-between"><span>CMP Ministries Platform — ${footerLabel}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
  });
  await p.close(); fs.unlinkSync(tmp);
  console.log("wrote", name + ".pdf", Math.round(fs.statSync(path.join(outDir, name + ".pdf")).size / 1024) + " KB");
}

const combined = [];
for (const v of volumes) {
  const md = fs.readFileSync(path.join(handover, v.file), "utf8");
  const { body, toc } = render(stripLeadingH1(md), v);
  const intro = `<h1>${v.title}</h1>`;
  await toPdf(page(cover(v) + tocHtml(toc) + intro + body, v.title), v.out, v.title);
  combined.push({ v, body: `<div class="volume-start">${cover(v)}${tocHtml(toc)}<h1>${v.title}</h1>${body}</div>` });
}
await toPdf(page(`<section class="cover"><div class="vol">Handover Pack</div><h1>CMP Ministries Platform</h1><div class="sub">Complete handover documentation: system documentation, user manual, installation and operations, handover register, API reference and verification checklist.</div><div class="meta"><div class="org">Comfort My People Ministries, Rwanda</div>${today}</div></section>` + combined.map((c, i) => (i === 0 ? c.body.replace('class="volume-start"', "") : c.body)).join(""), "Handover Pack"), "00-CMP-Handover-Pack-Complete", "Complete Handover Pack");
await browser.close();
