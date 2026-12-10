import type { Metadata } from "next";
import { requireUser } from "@/auth/guard";
import { roleDescriptions, roleLabels } from "@cmp/shared/permissions";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="My account" description={`${user.name} · ${user.email}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Your role">
          <p className="font-semibold">{roleLabels[user.role]}</p>
          <p className="mt-1 text-body text-ink-600">{roleDescriptions[user.role]}</p>
        </Panel>
        <Panel title="Change password"><PasswordForm /></Panel>
      </div>
    </>
  );
}
