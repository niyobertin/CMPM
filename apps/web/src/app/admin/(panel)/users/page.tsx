import type { Metadata } from "next";
import { requirePermission } from "@/auth/guard";
import { roleDescriptions, roleLabels } from "@cmp/shared/permissions";
import { listUsers, type StaffAccount } from "@/auth/users-store";
import { roles } from "@cmp/shared/enums";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import { EditUserButton, NewUserButton } from "./new-user-form";

export const metadata: Metadata = { title: "Staff accounts" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

export default async function UsersPage() {
  const admin = await requirePermission("users:manage");
  const users = await listUsers();
  return (
    <>
      <PageHeader title="Staff accounts" description="Who can sign in to the dashboard and what each person may do." actions={<NewUserButton />} />
      <div className="space-y-6">
        <Panel>
          <ul className="divide-y divide-ink-100">
            {users.map((user) => <UserRow key={user.id} user={user} isSelf={user.id === admin.id} />)}
          </ul>
        </Panel>
        <Panel title="Roles">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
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

function UserRow({ user, isSelf }: { user: StaffAccount; isSelf: boolean }) {
  return (
    <li className="flex flex-wrap items-center gap-4 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{user.name} {isSelf && <span className="text-xs font-normal text-ink-500">(you)</span>}</p>
        <p className="text-sm text-ink-500">{user.email} · last sign-in {user.lastLoginAt ? dateFormat.format(new Date(user.lastLoginAt)) : "never"}</p>
      </div>
      <StatusBadge tone={user.active ? "active" : "inactive"}>{user.active ? "Active" : "Deactivated"}</StatusBadge>
      <span className="text-sm font-semibold text-ink-700">{roleLabels[user.role]}</span>
      {!isSelf && <EditUserButton id={user.id} name={user.name} role={user.role} active={user.active} />}
    </li>
  );
}
