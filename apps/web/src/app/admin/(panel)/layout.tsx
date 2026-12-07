import { requireUser } from "@/auth/guard";
import { can } from "@/auth/permissions";
import { adminNav } from "@/components/admin/nav-items";
import { Sidebar } from "@/components/admin/sidebar";
import { TopBar } from "@/components/admin/top-bar";

/** Signed-in area: sidebar (filtered by role), top bar and page content. */
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const groups = adminNav
    .map((group) => ({ ...group, items: group.items.filter((item) => can(user.role, item.permission)) }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="lg:pl-64">
      <Sidebar groups={groups} />
      <TopBar user={user} />
      <main id="content" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
