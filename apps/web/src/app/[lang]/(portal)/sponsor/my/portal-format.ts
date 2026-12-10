import { formatMoney } from "@cmp/shared/donations/config";
import type { MoneyTotal, SponsorGift } from "@/lib/sponsor-session";

/** Totals per currency of a list of gifts. */
export function totalsOf(gifts: SponsorGift[]): MoneyTotal[] {
  const totals = new Map<string, number>();
  for (const gift of gifts) totals.set(gift.currency, (totals.get(gift.currency) ?? 0) + gift.amountMinor);
  return [...totals].map(([currency, amountMinor]) => ({ currency, amountMinor }));
}

/** "RWF 50,000 + US$40": currencies are listed side by side, never converted or added. */
export function formatTotals(totals: MoneyTotal[], intlLocale: string): string {
  return totals.map((total) => formatMoney(total.amountMinor, total.currency, intlLocale)).join(" + ");
}

/** The currency the sponsor gives in most often, used for the giving chart. */
export function mainCurrency(gifts: SponsorGift[]): string | null {
  const counts = new Map<string, number>();
  for (const gift of gifts) counts.set(gift.currency, (counts.get(gift.currency) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export const confirmedGifts = (gifts: SponsorGift[]) => gifts.filter((gift) => gift.status === "succeeded");

/** Up to two initials for an avatar: "Example Sponsor" → "ES". */
export function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?";
}
