export type StatementLine = { reference: string; amount: number; fee: number };

/** Splits one CSV line, honouring double quotes. */
function cells(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) {
      out.push(current.trim());
      current = "";
    } else current += char;
  }
  out.push(current.trim());
  return out;
}

const toNumber = (value: string | undefined) => Number((value ?? "").replace(/[^\d.-]/g, "")) || 0;

/**
 * Reads a provider statement exported as CSV with columns: reference, amount, fee (optional).
 * A header row is skipped automatically; empty lines are ignored.
 */
export function parseStatement(text: string): StatementLine[] {
  return text
    .split(/\r?\n/)
    .map(cells)
    .filter((row) => row[0] && Number.isFinite(toNumber(row[1])) && toNumber(row[1]) > 0)
    .map(([reference, amount, fee]) => ({ reference, amount: toNumber(amount), fee: toNumber(fee) }));
}
