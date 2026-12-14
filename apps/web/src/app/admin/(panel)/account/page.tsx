import type { Metadata } from "next";
import { requireUser } from "@/auth/guard";
import { roleDescriptions, roleLabels } from "@cmp/shared/permissions";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="My account" description={`${user.name} · ${user.email}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your details">
          <dl className="space-y-2 text-body">
            <Detail label="Name" value={user.name} />
            <Detail label="Email" value={user.email} />
            <Detail label="Phone" value={user.phone} />
            <Detail label="Job title" value={user.jobTitle} />
          </dl>
          <div className="mt-4"><ProfileForm name={user.name} email={user.email} phone={user.phone ?? ""} jobTitle={user.jobTitle ?? ""} /></div>
        </Panel>
        <Panel title="Your role">
          <p className="font-semibold">{roleLabels[user.role]}</p>
          <p className="mt-1 text-body text-ink-600">{roleDescriptions[user.role]}</p>
        </Panel>
        <Panel title="Change password"><PasswordForm /></Panel>
      </div>
    </>
  );
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex gap-3">
      <dt className="w-24 shrink-0 text-ink-500">{label}</dt>
      <dd className="min-w-0 break-words font-semibold text-ink-900">{value || "Not set"}</dd>
    </div>
  );
}
