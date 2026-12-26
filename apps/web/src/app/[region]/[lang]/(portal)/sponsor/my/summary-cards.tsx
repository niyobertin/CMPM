import { CircleAlert, Clock, HandHeart, HeartHandshake, Users } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { formatTotals } from "./portal-format";

type SummaryCardsProps = { portal: SponsorPortal; t: Dictionary["portal"]; locale: Locale };

/** Headline numbers as dashboard stat tiles; each opens the section with the detail. */
export function SummaryCards({ portal, t, locale }: SummaryCardsProps) {
  const count = (status: string) => formatNumber(portal.gifts.filter((gift) => gift.status === status).length, locale);
  const href = (tab: string) => `/${locale}/sponsor/my?tab=${tab}`;
  return (
    <StatGrid>
      <StatCard icon={Users} label={t.statChildren} value={formatNumber(portal.children.length, locale)} href={href("children")} />
      <StatCard icon={HeartHandshake} tone="sky" label={t.ledger.statActive} value={formatNumber(portal.activeSponsorships, locale)} href={href("children")} />
      <StatCard icon={Clock} tone="accent" label={t.ledger.statPending} value={count("pending")} href={href("payments")} />
      <StatCard icon={HandHeart} label={t.ledger.statApproved} value={formatTotals(portal.totals, intlLocales[locale])} href={href("payments")} />
      <StatCard icon={CircleAlert} tone="danger" label={t.ledger.statRejected} value={count("rejected")} href={href("payments")} />
    </StatGrid>
  );
}
