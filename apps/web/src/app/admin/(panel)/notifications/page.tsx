import type { Metadata } from "next";
import { can } from "@cmp/shared/permissions";
import { requireUser } from "@/auth/guard";
import { PageHeader } from "@/components/admin/page-header";
import { TabBar, type TabItem } from "@/components/admin/tab-bar";
import { AllView } from "./all-view";
import { DeliveryView } from "./delivery-view";
import { PreferencesView } from "./preferences-view";
import { TemplatesView } from "./templates-view";

export const metadata: Metadata = { title: "Notifications" };

type Params = Record<string, string | undefined>;

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireUser();
  const params = await searchParams;
  const monitor = can(user.role, "delivery:read");
  const tabs: TabItem[] = [
    { id: "all", label: "All", href: "/admin/notifications" },
    ...(monitor ? [{ id: "delivery", label: "Delivery logs", href: "/admin/notifications?tab=delivery" }, { id: "templates", label: "Templates", href: "/admin/notifications?tab=templates" }] : []),
    { id: "preferences", label: "Preferences", href: "/admin/notifications?tab=preferences" },
  ];
  const active = tabs.find((tab) => tab.id === params.tab)?.id ?? "all";
  return (
    <>
      <PageHeader title="Notifications" description="Real-time alerts, messages and system events for your organization." />
      <TabBar tabs={tabs} active={active} label="Notification sections" />
      {active === "all" && <AllView params={params} />}
      {active === "delivery" && <DeliveryView params={params} canRetry={can(user.role, "delivery:write")} />}
      {active === "templates" && <TemplatesView params={params} canEdit={can(user.role, "delivery:write")} />}
      {active === "preferences" && <PreferencesView />}
    </>
  );
}
