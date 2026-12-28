import { ListPager } from "@/components/ui/list-pager";
import { offsetOf, pagesQuery } from "@/lib/list-pages";
import type { Metadata } from "next";
import { connection } from "next/server";
import { LogIn, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView } from "@/lib/list-view";
import { requirePermission } from "@/auth/guard";
import { roleDescriptions, roleLabels } from "@cmp/shared/permissions";
import { listUsers, type StaffAccount } from "@/auth/users-store";
import { roles } from "@cmp/shared/enums";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import { EditUserButton, NewUserButton } from "./new-user-form";
import { UserAccessButtons } from "./user-access-buttons";

export const metadata: Metadata = { title: "Staff accounts" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

export default async function UsersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const admin = await requirePermission("users:manage");
  const params = await searchParams;
  const { all: users, pages } = await listUsers(pagesQuery(params, ["all"]));
  await connection();
  return (
    <>
      <PageHeader title="Staff accounts" actions={<NewUserButton />} />
      <UserStats users={users} />
      <div className="space-y-6">
        <Panel>
          <ul className="divide-y divide-ink-100">
            {pages.all.items.map((user, i) => <UserRow key={user.id} n={offsetOf(pages.all) + i + 1} user={user} isSelf={user.id === admin.id} />)}
          </ul>
          <ListPager params={params} name="all" list={pages.all} />
        </Panel>
        <Panel title="Roles">
          <dl className="grid gap-3 text-body sm:grid-cols-2">
            {roles.map((role) => (
              <div key={role}>
                <dt className="font-semibold">{roleLabels[role]}</dt>
                <dd className="text-ink-600">{roleDescriptions[role]}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}

function UserStats({ users }: { users: StaffAccount[] }) {
  const active = users.filter((u) => u.active).length;
  const recent = applyListView(users, { period: "month", sort: "newest" }, (u) => u.lastLoginAt).length;
  return (
    <StatGrid>
      <StatCard icon={ShieldCheck} label="Staff accounts" value={users.length} />
      <StatCard icon={UserCheck} label="Active" value={active} tone="sky" />
      <StatCard icon={UserX} label="Deactivated" value={users.length - active} tone="ink" />
      <StatCard icon={LogIn} label="Signed in this month" value={recent} tone="accent" />
    </StatGrid>
  );
}

function UserRow({ user, isSelf, n }: { user: StaffAccount; isSelf: boolean; n: number }) {
  return (
    <li className="flex flex-wrap items-center gap-4 py-3">
      <span className="w-6 text-caption font-semibold text-ink-400 tabular-nums">{n}</span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{user.name} {isSelf && <span className="text-caption font-normal text-ink-500">(you)</span>}</p>
        <p className="text-body text-ink-500">{user.email} · last sign-in {user.lastLoginAt ? dateFormat.format(new Date(user.lastLoginAt)) : "never"}</p>
      </div>
      <StatusBadge tone={user.active ? "active" : "inactive"}>{user.active ? "Active" : "Deactivated"}</StatusBadge>
      <span className="text-body font-semibold text-ink-700">{roleLabels[user.role]}</span>
      <EditUserButton id={user.id} name={user.name} email={user.email} role={user.role} active={user.active} isSelf={isSelf} />
      {!isSelf && <UserAccessButtons id={user.id} name={user.name} active={user.active} />}
    </li>
  );
}
