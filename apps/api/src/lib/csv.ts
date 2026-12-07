/** Quotes a cell and neutralises spreadsheet formulas (=, +, -, @). */
function cell(value: unknown): string {
  const text = value == null ? "" : String(value);
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** CSV with a UTF-8 BOM so Excel opens accents correctly. */
export function toCsv(rows: unknown[][]): string {
  return "﻿" + rows.map((row) => row.map(cell).join(",")).join("\r\n");
}
