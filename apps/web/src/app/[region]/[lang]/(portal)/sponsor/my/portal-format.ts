import { formatMoney, usdCentsOf } from "@cmp/shared/donations/config";
import type { MoneyTotal, SponsorGift } from "@/lib/sponsor-session";

/** Every gift is shown to sponsors in USD; RWF gifts are converted at the published rate. */
export const giftUsd = (gift: SponsorGift) => usdCentsOf(gift.amountMinor, gift.currency);

/** A gift as `US$40.00`. */
export const formatGift = (gift: SponsorGift, intlLocale: string) =>
  formatMoney(giftUsd(gift), "USD", intlLocale);

/** One USD total for a list of gifts. */
export function totalsOf(gifts: SponsorGift[]): MoneyTotal[] {
  const amountMinor = gifts.reduce((total, gift) => total + giftUsd(gift), 0);
  return amountMinor > 0 ? [{ currency: "USD", amountMinor }] : [];
}

/** Money totals as one USD figure, `US$120.00`, whatever each part was paid in. */
export function formatTotals(totals: MoneyTotal[], intlLocale: string): string {
  const usd = totals.reduce((sum, total) => sum + usdCentsOf(total.amountMinor, total.currency), 0);
  return formatMoney(usd, "USD", intlLocale);
}

/** The currency the sponsor's giving is shown in; always USD. */
export const mainCurrency = (gifts: SponsorGift[]): string | null => (gifts.length > 0 ? "USD" : null);

export const confirmedGifts = (gifts: SponsorGift[]) => gifts.filter((gift) => gift.status === "succeeded");

/** Up to two initials for an avatar: "Example Sponsor" → "ES". */
export function initials(name: string): string {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?";
}
