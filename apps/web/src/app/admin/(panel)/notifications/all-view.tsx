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
import { StatCard, StatGrid } from "@/components/admin/stat-card";

type Params = Record<string, string | undefined>;

const cards = [
  { key: "payment", label: "Payments", icon: CreditCard, tone: "success" as const },
  { key: "sponsorship", label: "Sponsorships", icon: HeartHandshake, tone: "accent" as const },
  { key: "child", label: "Child updates", icon: Users, tone: "brand" as const },
  { key: "message", label: "Messages", icon: Mail, tone: "sky" as const },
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
      <StatGrid>
        <StatCard icon={Bell} label="Total" value={summary.total} hint={`${summary.unread} unread`} tone="brand" />
        {cards.map(({ key, ...card }) => <StatCard key={key} {...card} value={count(key)} hint={`Today ${summary.byCategory[key]?.today ?? 0}`} />)}
      </StatGrid>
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
