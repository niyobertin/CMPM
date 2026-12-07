import { intlLocales, type Locale } from "@/i18n/config";

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(intlLocales[locale]).format(value);
}

export function formatRwf(amount: number, locale: Locale): string {
  return `RWF ${formatNumber(amount, locale)}`;
}

/** Formats an ISO date (`2026-03-14`) as a long, localized date. */
export function formatDate(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocales[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Kigali",
  }).format(new Date(isoDate));
}

/** Short day + month parts for date badges on event cards. */
export function dateBadgeParts(isoDate: string, locale: Locale) {
  const date = new Date(isoDate);
  const options = { timeZone: "Africa/Kigali" } as const;
  return {
    day: new Intl.DateTimeFormat(intlLocales[locale], { ...options, day: "2-digit" }).format(date),
    month: new Intl.DateTimeFormat(intlLocales[locale], { ...options, month: "short" }).format(date),
  };
}
