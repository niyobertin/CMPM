/**
 * Shared "time period + sort" rules for dashboard lists. The choice lives in the
 * address (?period=week&sort=oldest), so a refresh or a shared link keeps it.
 * Days are counted in Kigali time.
 */

import { connection } from "next/server";

export const periods = ["all", "today", "week", "month", "custom"] as const;
export type Period = (typeof periods)[number];
export type SortOrder = "newest" | "oldest" | "manual";

export type ListView = { period: Period; from?: string; to?: string; sort: SortOrder };
type Params = Record<string, string | undefined>;

const isDay = (value?: string): value is string => Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
const kigaliDayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali" });

/** "YYYY-MM-DD" of a moment, in Kigali. A bare day string is kept as it is. */
export function kigaliDay(value: string | Date): string {
  if (typeof value === "string" && isDay(value)) return value;
  return kigaliDayFormat.format(new Date(value));
}

function shiftDay(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/**
 * Reads the period and sort from the address; anything unknown falls back to the defaults.
 * Waits for the request first, so "today" is the real today and never a build-time date.
 */
export async function readListView(params: Params, defaultSort: SortOrder = "newest"): Promise<ListView> {
  await connection();
  const period = periods.find((p) => p === params.period) ?? "all";
  const sorts: SortOrder[] = defaultSort === "manual" ? ["manual", "newest", "oldest"] : ["newest", "oldest"];
  const sort = sorts.find((s) => s === params.sort) ?? defaultSort;
  return { period, sort, from: isDay(params.from) ? params.from : undefined, to: isDay(params.to) ? params.to : undefined };
}

/** First and last day (inclusive) of the chosen period. Weeks start on Monday. */
export function dateRange(view: ListView, now = new Date()): { from?: string; to?: string } {
  const today = kigaliDay(now);
  if (view.period === "today") return { from: today, to: today };
  if (view.period === "week") {
    const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
    return { from: shiftDay(today, -weekday), to: today };
  }
  if (view.period === "month") return { from: `${today.slice(0, 8)}01`, to: today };
  if (view.period === "custom") return { from: view.from, to: view.to };
  return {};
}

/** Keeps the items inside the period, then orders them by date (or leaves the manual order). */
export function applyListView<T>(items: T[], view: ListView, dateOf: (item: T) => string | null | undefined): T[] {
  const { from, to } = dateRange(view);
  const inRange = items.filter((item) => {
    if (!from && !to) return true;
    const raw = dateOf(item);
    if (!raw) return false;
    const day = kigaliDay(raw);
    return (!from || day >= from) && (!to || day <= to);
  });
  if (view.sort === "manual") return inRange;
  const time = (item: T) => {
    const raw = dateOf(item);
    return raw ? new Date(raw).getTime() : 0;
  };
  const direction = view.sort === "oldest" ? 1 : -1;
  return [...inRange].sort((a, b) => (time(a) - time(b)) * direction);
}

/** "RWF 120,000 · USD 50": one total per currency, biggest share first. */
export function totalsByCurrency<T>(rows: T[], amount: (row: T) => number, currency: (row: T) => string, format: (minor: number, currency: string) => string): string {
  const sums = new Map<string, number>();
  for (const row of rows) sums.set(currency(row), (sums.get(currency(row)) ?? 0) + amount(row));
  if (sums.size === 0) return format(0, "RWF");
  return [...sums.entries()].sort((a, b) => (a[0] === "RWF" ? -1 : b[0] === "RWF" ? 1 : b[1] - a[1])).map(([c, minor]) => format(minor, c)).join(" · ");
}
