import { formatMoney } from "@cmp/shared/donations/config";
import { CircleAlert, CircleCheck, Clock, Mail, Newspaper, type LucideIcon } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { Panel } from "@/components/admin/panel";
import type { ViewProps } from "./portal-views";

type Notice = { id: string; date: string; icon: LucideIcon; text: string };

const LIMIT = 20;
const paymentIcons = { succeeded: CircleCheck, pending: Clock, failed: CircleAlert };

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
    text: fill(t.notice[g.status], { amount: formatMoney(g.amountMinor, g.currency, intlLocales[locale]) }),
  }));
  return [...updates, ...letters, ...payments].sort((a, b) => b.date.localeCompare(a.date)).slice(0, LIMIT);
}

export function NotificationsView({ portal, t, locale }: ViewProps) {
  const notices = noticesFor(portal, t.portal, locale);
  return (
    <Panel>
      {notices.length === 0 ? <p className="text-ink-600">{t.portal.noNotifications}</p> : <NoticeList notices={notices} locale={locale} />}
    </Panel>
  );
}

export function NoticeList({ notices, locale }: { notices: Notice[]; locale: Locale }) {
  return (
    <ul className="-my-2 divide-y divide-ink-100">
      {notices.map(({ id, date, icon: Icon, text }) => (
        <li key={id} className="flex gap-3 py-3 text-body">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700"><Icon className="size-4" aria-hidden /></span>
          <div className="min-w-0">
            <p className="text-ink-800">{text}</p>
            <p className="mt-1 text-xs text-ink-500">{formatDate(date, locale)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
