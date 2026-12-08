import type { Metadata } from "next";
import { FolderOpen, MessageSquareText, Trash2, TriangleAlert, UserX, Users } from "lucide-react";
import Link from "next/link";
import { requirePermission } from "@/auth/guard";
import { getSmsOverview } from "@/cms/sms-store";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatCard } from "../dashboard/stat-card";
import { longDate } from "../giving-labels";
import { deleteTemplateAction } from "./actions";
import { AddContactButton, ImportContactsButton, NewCampaignButton, NewGroupButton, NewTemplateButton } from "./sms-modals";

export const metadata: Metadata = { title: "Bulk SMS" };

export default async function SmsPage() {
  await requirePermission("sms:send");
  const o = await getSmsOverview();

  return (
    <>
      <PageHeader
        title="Bulk SMS"
        description={o.provider ? `Provider: ${o.provider.name}${o.provider.isTest ? " (test mode, no real messages)" : ""} · Sender ID: ${o.senderId ?? "provider default (approval pending)"}` : "Not configured yet"}
        actions={<NewCampaignButton groups={o.groups} templates={o.templates} contacts={o.contacts - o.optedOut} disabled={!o.provider} />}
      />
      {!o.senderId && (
        <p className="mb-6 flex items-start gap-2 rounded-xl bg-accent-500/10 px-4 py-3 text-sm text-accent-700">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> The official sender ID (e.g. “CMP”) is not approved yet. Messages use the provider’s default sender until SMS_SENDER_ID is set on the server.
        </p>
      )}
      <div className="mb-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Contacts" value={o.contacts} href="/admin/sms/contacts" />
        <StatCard icon={UserX} label="Opted out" value={o.optedOut} href="/admin/sms/contacts" />
        <StatCard icon={FolderOpen} label="Groups" value={o.groups.length} />
        <StatCard icon={MessageSquareText} label="Campaigns" value={o.campaigns.length} />
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <ImportContactsButton />
        <AddContactButton />
        <NewGroupButton />
        <NewTemplateButton />
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Campaigns">
          <ul className="divide-y divide-ink-100 text-sm">
            {o.campaigns.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <Link href={`/admin/sms/campaigns/${c.id}`} className="font-semibold text-brand-700 hover:underline">{c.title}</Link>
                <span className="text-ink-500">{c.group_name ?? "Everyone"} · {longDate(c.created_at)}</span>
                <span className="ml-auto flex gap-2 text-xs">
                  <span className="rounded-full bg-success/10 px-2 py-0.5 font-semibold text-success">{c.delivered + c.sent} sent</span>
                  {c.failed > 0 && <span className="rounded-full bg-danger/10 px-2 py-0.5 font-semibold text-danger">{c.failed} failed</span>}
                  {c.queued > 0 && <span className="rounded-full bg-ink-100 px-2 py-0.5 font-semibold">{c.queued} queued</span>}
                </span>
              </li>
            ))}
            {o.campaigns.length === 0 && <li className="py-6 text-center text-ink-500">No campaigns yet.</li>}
          </ul>
        </Panel>
        <div className="space-y-6">
          <Panel title="Groups">
            <ul className="divide-y divide-ink-100 text-sm">
              {o.groups.map((g) => <li key={g.id} className="flex justify-between py-2"><span>{g.name}</span><span className="text-ink-500">{g.members} contacts</span></li>)}
              {o.groups.length === 0 && <li className="py-2 text-ink-500">No groups yet.</li>}
            </ul>
          </Panel>
          <Panel title="Templates">
            <ul className="divide-y divide-ink-100 text-sm">
              {o.templates.map((t) => (
                <li key={t.id} className="flex items-start justify-between gap-2 py-2">
                  <span><strong>{t.name}</strong><span className="block text-ink-500">{t.body}</span></span>
                  <form><ConfirmButton message="Delete this template?" formAction={deleteTemplateAction.bind(null, t.id)} className="text-danger"><Trash2 className="size-4" aria-label="Delete" /></ConfirmButton></form>
                </li>
              ))}
              {o.templates.length === 0 && <li className="py-2 text-ink-500">No templates yet.</li>}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}
