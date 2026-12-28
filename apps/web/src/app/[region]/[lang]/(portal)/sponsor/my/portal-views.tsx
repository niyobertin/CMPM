import { ListPager } from "@/components/ui/list-pager";
import { Bell, CircleAlert, Clock, HeartHandshake, Wallet, type LucideIcon } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { intlLocales } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatNumber } from "@/lib/format";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { Panel } from "@/components/admin/panel";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { LocalizedLink } from "@/components/ui/localized-link";
import { ActionCenter } from "./action-center";
import { ChildPanel } from "./child-panel";
import { GivingChart } from "./giving-chart";
import { NoticeList, noticesFor } from "./notifications-view";
import { PaymentsList } from "./payments-list";
import { formatTotals } from "./portal-format";
import { SummaryCards } from "./summary-cards";

export type ViewProps = { portal: SponsorPortal; params: Record<string, string | undefined>; t: Dictionary; locale: Locale };

const RECENT = 5;

/** The home page: what needs attention, the numbers, giving over time and recent activity. */
export function OverviewView({ portal, t, locale }: ViewProps) {
  const activity = noticesFor(portal, t.portal, locale).slice(0, RECENT);
  const seeAll = activity.length > 0 && <LocalizedLink href="/sponsor/my?tab=notifications" className="text-body font-semibold whitespace-nowrap text-brand-700 hover:underline">{t.portal.seeAll} →</LocalizedLink>;
  return (
    <>
      <SummaryCards portal={portal} t={t.portal} locale={locale} />
      <ActionCenter portal={portal} t={t.portal} locale={locale} />
      <PendingPayments portal={portal} t={t} locale={locale} />
      <div className="grid items-start gap-6 xl:grid-cols-3">
        <GivingChart gifts={portal.gifts} t={t.portal} locale={locale} className="xl:col-span-2" />
        <Panel title={t.portal.recentActivity} actions={seeAll}>
          {activity.length === 0 ? <EmptyGifts t={t} icon={Bell} title={t.empty.notifications.title} /> : <NoticeList notices={activity} locale={locale} />}
        </Panel>
      </div>
    </>
  );
}

export function ChildrenView({ portal, t, locale }: ViewProps) {
  if (portal.children.length === 0) return <Panel><EmptyGifts t={t} icon={HeartHandshake} title={t.empty.sponsored.title} text={t.portal.noChildren} /></Panel>;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {portal.children.map((child) => <ChildPanel key={child.id} child={child} t={t} locale={locale} />)}
    </div>
  );
}

/** Payments still waiting for approval; they leave this list once decided and stay in the history. */
function PendingPayments({ portal, t, locale }: Omit<ViewProps, "params">) {
  const pending = portal.gifts.filter((gift) => gift.status === "pending");
  return (
    <Panel title={t.portal.ledger.pendingTitle} className="mb-6">
      {pending.length === 0 ? <p className="text-body text-ink-600">{t.portal.ledger.noPending}</p> : <PaymentsList gifts={pending} t={t} locale={locale} />}
    </Panel>
  );
}

/** Every payment with its status, with the confirmed total and what is still open. */
export function PaymentsView({ portal, params, t, locale }: ViewProps) {
  const count = (status: string) => formatNumber(portal.gifts.filter((g) => g.status === status).length, locale);
  return (
    <>
      <StatGrid>
        <StatCard icon={Wallet} label={t.portal.totalConfirmed} value={formatTotals(portal.totals, intlLocales[locale])} />
        <StatCard icon={Clock} tone="accent" label={t.portal.paymentStatuses.pending} value={count("pending")} />
        <StatCard icon={CircleAlert} tone="danger" label={t.portal.paymentStatuses.rejected} value={count("rejected")} />
        <StatCard icon={CircleAlert} tone="danger" label={t.portal.paymentStatuses.failed} value={count("failed")} />
      </StatGrid>
      <PendingPayments portal={portal} t={t} locale={locale} />
      <Panel title={t.portal.historyTitle}>
        {portal.gifts.length === 0 ? <EmptyGifts t={t} icon={Wallet} title={t.empty.payments.title} /> : <PaymentsList gifts={portal.pages?.payments.items ?? portal.gifts} t={t} locale={locale} />}
        {portal.pages && <ListPager params={params} name="payments" list={portal.pages.payments} labels={t.pagination} />}
      </Panel>
    </>
  );
}

type EmptyGiftsProps = { t: Dictionary; icon: LucideIcon; title: string; text?: string };

/** Empty panel in the sponsor app: what is missing, and a way to sponsor a child. */
export function EmptyGifts({ t, icon, title, text }: EmptyGiftsProps) {
  const cta = <ButtonLink href="/sponsor/my?tab=discover" variant="donate" size="sm">{t.portal.sponsorCta}</ButtonLink>;
  return <EmptyState variant="bare" size="sm" icon={icon} title={title} description={text ?? t.portal.noGiftsYet} action={cta} />;
}
