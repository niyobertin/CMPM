import { intlLocales, type Locale } from "@/i18n/config";

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocales[locale]).format(value);
}

export function formatRwf(amount: number, locale: Locale): string {
  return `RWF ${formatNumber(amount, locale)}`;
}

function parseDate(isoDate: string): Date | null {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formats an ISO date (`2026-03-14`) as a long, localized date; empty when the CMS date is missing. */
export function formatDate(isoDate: string, locale: Locale): string {
  const date = parseDate(isoDate);
  if (!date) return "—";
  return new Intl.DateTimeFormat(intlLocales[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Kigali",
  }).format(date);
}

/** Short day + month parts for date badges on event cards. */
export function dateBadgeParts(isoDate: string, locale: Locale) {
  const date = parseDate(isoDate);
  const options = { timeZone: "Africa/Kigali" } as const;
  return {
    day: date ? new Intl.DateTimeFormat(intlLocales[locale], { ...options, day: "2-digit" }).format(date) : "—",
    month: date ? new Intl.DateTimeFormat(intlLocales[locale], { ...options, month: "short" }).format(date) : "",
  };
}
