import { can } from "@cmp/shared/permissions";
import { Suspense } from "react";
import { requireUser } from "@/auth/guard";
import { getNotifications } from "@/cms/letters-store";
import { adminNav, isNavParent, type NavGroup, type NavItem } from "@/components/admin/nav-items";
import { Sidebar } from "@/components/admin/sidebar";
import { AdminFrame } from "@/components/admin/sidebar-context";
import { IdleLogout } from "@/components/auth/idle-logout";
import { idleSignOut, keepSessionAlive } from "../login/actions";
import { PageSkeleton } from "@/components/admin/page-skeletons";
import { SidebarSkeleton, TopBarSkeleton } from "@/components/admin/skeletons";
import { TopBar } from "@/components/admin/top-bar";

/**
 * Signed-in area. Sidebar, header and page stream in separately so the frame appears at once.
 * Every page and API call still checks the session and permissions itself.
 */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminFrame>
      <IdleLogout storageKey="cmp-active-staff" signOut={idleSignOut} ping={keepSessionAlive} />
      <Suspense fallback={<SidebarSkeleton />}>
        <PanelSidebar />
      </Suspense>
      <Suspense fallback={<TopBarSkeleton />}>
        <PanelTopBar />
      </Suspense>
      <main id="content" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
      </main>
    </AdminFrame>
  );
}

async function PanelSidebar() {
  const user = await requireUser();
  const groups: NavGroup[] = adminNav
    .map((group) => {
      const items: NavItem[] = [];
      for (const item of group.items) {
        if (!isNavParent(item)) {
          if (can(user.role, item.permission)) items.push(item);
          continue;
        }
        const children = item.children.filter((child) => can(user.role, child.permission));
        if (children.length > 0) items.push({ label: item.label, icon: item.icon, children });
      }
      return { label: group.label, items };
    })
    .filter((group) => group.items.length > 0);
  return <Sidebar groups={groups} />;
}

async function PanelTopBar() {
  const [user, notifications] = await Promise.all([requireUser(), getNotifications().catch(() => null)]);
  return <TopBar user={user} notifications={notifications} />;
}
