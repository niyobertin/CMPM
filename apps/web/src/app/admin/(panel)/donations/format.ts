import { fromMinor, usdCentsOf } from "@cmp/shared/donations/config";
import type { ReportRow } from "@/lib/api-types";

/** Explicit `RWF 4,850,000` / `USD 2,450.00`; amounts stay integer minor units. */
export function formatDonationCurrency(
  amountMinor: number,
  currency: string,
): string {
  const digits = currency === "RWF" ? 0 : 2;
  const value = new Intl.NumberFormat("en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(fromMinor(amountMinor, currency));
  return `${currency} ${value}`;
}

/** A gift in USD cents, whatever it was paid in. */
export const usdMinor = (amountMinor: number, currency: string) =>
  usdCentsOf(amountMinor, currency);

/** `USD 2,450.00` for a gift paid in RWF or USD. */
export function formatGiftUsd(amountMinor: number, currency: string): string {
  return formatDonationCurrency(usdMinor(amountMinor, currency), "USD");
}

/** The API's per-currency rows added up in USD (months, channels, purposes…). */
export function usdRows(rows: ReportRow[]): ReportRow[] {
  const totals = new Map<string, { cents: number; count: number }>();
  for (const row of rows) {
    const key = row.key ?? "";
    const current = totals.get(key) ?? { cents: 0, count: 0 };
    totals.set(key, {
      cents: current.cents + usdMinor(Number(row.total), row.currency),
      count: current.count + Number(row.count),
    });
  }
  return [...totals]
    .map(([key, value]) => ({
      key,
      currency: "USD",
      total: String(value.cents),
      count: String(value.count),
    }))
    .sort((a, b) => String(a.key).localeCompare(String(b.key)));
}

const monthKey = (date: Date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;

/** A month key (`2026-12`) moved by `delta` months. */
function shiftMonth(key: string, delta: number): string {
  const [year, month] = key.split("-").map(Number);
  return monthKey(new Date(Date.UTC(year, month - 1 + delta, 1)));
}

/** Monthly USD rows, zero-filled so the chart covers every month up to the newest gift. */
export function monthlyUsdRows(rows: ReportRow[], months = 12): ReportRow[] {
  const byMonth = new Map(usdRows(rows).map((row) => [String(row.key), row]));
  const newest = [...byMonth.keys()].sort().at(-1);
  if (!newest) return [];
  const wanted = Array.from({ length: months }, (_, index) => shiftMonth(newest, index - (months - 1)));
  return wanted.map(
    (key) =>
      byMonth.get(key) ?? { key, currency: "USD", total: "0", count: "0" },
  );
}
