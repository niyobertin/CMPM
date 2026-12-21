import { Bell, CreditCard, HeartHandshake, Mail, Users } from "lucide-react";
import { EmptyList } from "@/components/admin/empty-list";
import { TabBar } from "@/components/admin/tab-bar";
import { UrlPagination } from "@/components/ui/url-pagination";
import { categoryTabs } from "@/components/admin/notification-visuals";
import { roles } from "@cmp/shared/enums";
import { can, roleLabels, type Permission } from "@cmp/shared/permissions";
import { listEvents, listNotificationPage } from "@/cms/notifications-store";
import { Filters } from "./filters";
import { NotificationTable } from "./notification-table";
import { SummaryCard } from "./summary-card";

type Params = Record<string, string | undefined>;

const cards = [
  { key: "payment", label: "Payments", icon: CreditCard, tone: "bg-success/10 text-success" },
  { key: "sponsorship", label: "Sponsorships", icon: HeartHandshake, tone: "bg-accent-500/15 text-accent-700" },
  { key: "child", label: "Child updates", icon: Users, tone: "bg-brand-50 text-brand-700" },
  { key: "message", label: "Messages", icon: Mail, tone: "bg-sky-100 text-ink-800" },
] as const;

function hrefFor(params: Params, category: string): string {
  const next = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...params, category: category || undefined, page: undefined })) if (value && key !== "tab") next.set(key, value);
  return `/admin/notifications${next.size ? `?${next}` : ""}`;
}

/** The signed-in user's notifications: summary cards, category tabs, filters and a table with bulk actions. */
export async function AllView({ params }: { params: Params }) {
  const [data, events] = await Promise.all([
    listNotificationPage({ category: params.category, status: params.status, range: params.range, q: params.q, page: params.page, pageSize: params.pageSize }),
    listEvents().catch(() => []),
  ]);
  const audience = Object.fromEntries(events.filter((event) => event.permission).map((event) => [event.key, roles.filter((role) => can(role, event.permission as Permission) && role !== "viewer").map((role) => roleLabels[role]).join(", ")]));
  const { summary } = data;
  const count = (key: string) => summary.byCategory[key]?.total ?? 0;
  const tabs = categoryTabs.map((tab) => ({ id: tab.id || "all", label: tab.label, count: tab.id ? count(tab.id) : summary.total, href: hrefFor(params, tab.id) }));
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <SummaryCard icon={Bell} label="Total" value={summary.total} hint={`${summary.unread} unread`} tone="bg-brand-50 text-brand-700" />
        {cards.map(({ key, ...card }) => <SummaryCard key={key} {...card} value={count(key)} hint={`Today ${summary.byCategory[key]?.today ?? 0}`} />)}
      </div>
      <TabBar tabs={tabs} active={params.category || "all"} label="Notification categories" />
      <Filters params={params} />
      {data.items.length === 0 ? (
        <EmptyList icon={Bell} title="No notifications" description="New payments, sponsorships, letters and system alerts will appear here the moment they happen." filtered={Boolean(params.q || params.status || params.range || params.category)} clearHref="/admin/notifications" />
      ) : (
        <>
          <NotificationTable items={data.items} audience={audience} />
          <UrlPagination params={{ ...params, tab: undefined }} page={data.page} pageSize={data.pageSize} total={data.total} />
        </>
      )}
    </>
  );
}
