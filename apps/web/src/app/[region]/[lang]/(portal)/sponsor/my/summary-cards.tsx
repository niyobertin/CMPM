import { Calendar, HandHeart, Receipt, Users } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDate, formatNumber } from "@/lib/format";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { confirmedGifts, formatTotals } from "./portal-format";

type SummaryCardsProps = { portal: SponsorPortal; t: Dictionary["portal"]; locale: Locale };

/** Four headline numbers as dashboard stat tiles; each opens the section with the detail. */
export function SummaryCards({ portal, t, locale }: SummaryCardsProps) {
  const confirmed = confirmedGifts(portal.gifts);
  const lastGift = confirmed[0]?.createdAt;
  const href = (tab: string) => `/${locale}/sponsor/my?tab=${tab}`;
  return (
    <StatGrid>
      <StatCard icon={Users} label={t.statChildren} value={formatNumber(portal.children.length, locale)} href={href("children")} />
      <StatCard icon={HandHeart} tone="accent" label={t.statGiven} value={formatTotals(portal.totals, intlLocales[locale]).replaceAll(" + ", " · ") || "—"} href={href("payments")} />
      <StatCard icon={Receipt} tone="sky" label={t.statGifts} value={formatNumber(confirmed.length, locale)} href={href("receipts")} />
      <StatCard icon={Calendar} tone="ink" label={t.statLastGift} value={lastGift ? formatDate(lastGift, locale) : "—"} />
    </StatGrid>
  );
}
