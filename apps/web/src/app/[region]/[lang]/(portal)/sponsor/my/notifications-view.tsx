import { Bell, CircleAlert, CircleCheck, Clock, Mail, Newspaper, type LucideIcon } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { Panel } from "@/components/admin/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { UrlPagination } from "@/components/ui/url-pagination";
import { getSponsorNotifications, getSponsorPreferences } from "@/lib/sponsor-session";
import { pageFromParams } from "@/lib/pagination";
import { formatGift } from "./portal-format";
import { LiveNotices } from "./live-notices";
import { NotificationPreferences } from "./notification-preferences";
import type { ViewProps } from "./portal-views";

type Notice = { id: string; date: string; icon: LucideIcon; text: string };

const paymentIcons = { succeeded: CircleCheck, pending: Clock, failed: CircleAlert, rejected: CircleAlert };

/**
 * A feed built from what the portal already knows (child news, delivered letters, payment results),
 * so no separate notification store is needed.
 */
export function noticesFor(portal: SponsorPortal, t: Dictionary["portal"], locale: Locale): Notice[] {
  const updates = portal.children.flatMap((child) =>
    child.updates.map((u) => ({ id: `u-${u.id}`, date: u.createdAt, icon: Newspaper, text: fill(t.notice.update, { name: child.fullName, title: u.title }) })),
  );
  const letters = portal.children.flatMap((child) =>
    child.letters.filter((l) => l.deliveredAt).map((l) => ({ id: `l-${l.id}`, date: l.deliveredAt as string, icon: Mail, text: fill(t.notice.letter, { name: child.fullName, subject: l.subject }) })),
  );
  const payments = portal.gifts.map((g) => ({
    id: `p-${g.reference}`,
    date: g.createdAt,
    icon: paymentIcons[g.status],
    text: fill(t.notice[g.status], { amount: formatGift(g, intlLocales[locale]) }),
  }));
  return [...updates, ...letters, ...payments].sort((a, b) => b.date.localeCompare(a.date));
}

export async function NotificationsView({ portal, params, t, locale }: ViewProps) {
  const [feed, preferences] = await Promise.all([getSponsorNotifications(), getSponsorPreferences()]);
  // Payments are announced by the stored notifications; the rest of the history is built from what the portal knows.
  const notices = noticesFor(portal, t.portal, locale).filter((notice) => !notice.id.startsWith("p-"));
  // The history is assembled from the portal data, so its page is cut here on the server.
  const history = pageFromParams(notices, params);
  const dates = Object.fromEntries(feed.items.map((item) => [item.id, formatDate(item.createdAt, locale)]));
  const n = t.portal.notify;
  const categories = [{ key: "payment", label: n.payment }, { key: "sponsorship", label: n.sponsorship }, { key: "child", label: n.child }];
  return (
    <Panel>
      <LiveNotices feed={feed} labels={n} formatDate={dates} />
      {notices.length === 0 && feed.items.length === 0 ? <EmptyState variant="bare" size="sm" icon={Bell} title={t.empty.notifications.title} description={t.portal.noNotifications} /> : notices.length > 0 && <NoticeList notices={history.shown} locale={locale} />}
      <UrlPagination params={params} page={history.page} pageSize={history.pageSize} total={notices.length} labels={t.pagination} />
      <NotificationPreferences title={n.prefsTitle} note={n.prefsNote} emailLabel={n.email} categories={categories} initial={preferences} />
    </Panel>
  );
}

export function NoticeList({ notices, locale }: { notices: Notice[]; locale: Locale }) {
  return <ul className="-my-2 divide-y divide-ink-100">{notices.map((notice) => <NoticeRow key={notice.id} notice={notice} locale={locale} />)}</ul>;
}

function NoticeRow({ notice: { date, icon: Icon, text }, locale }: { notice: Notice; locale: Locale }) {
  return (
    <li className="flex gap-3 py-3 text-body">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><Icon className="size-4" aria-hidden /></span>
      <div className="min-w-0">
        <p className="text-ink-800">{text}</p>
        <p className="mt-1 text-xs text-ink-500">{formatDate(date, locale)}</p>
      </div>
    </li>
  );
}
