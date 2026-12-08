import type { Metadata } from "next";
import { Download, Trash2 } from "lucide-react";
import { requirePermission } from "@/auth/guard";
import { listNewsletters, listSubscribers } from "@/cms/inbox-store";
import { Panel } from "@/components/admin/panel";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { SubmitButton } from "@/components/admin/submit-button";
import { buttonStyles } from "@/components/ui/button";
import { deleteSubscriberAction, setSubscriberActiveAction } from "./actions";
import { NewsletterButton } from "./newsletter-modal";

export const metadata: Metadata = { title: "Newsletter subscribers" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" });

export default async function SubscribersPage() {
  await requirePermission("inbox:read");
  const [subscribers, { campaigns, emailMode }] = await Promise.all([listSubscribers(), listNewsletters()]);
  const active = subscribers.filter((s) => s.active).length;

  return (
    <>
      <PageHeader
        title="Newsletter subscribers"
        description={`${active} active of ${subscribers.length}. Export the list to import it into your email tool.`}
        actions={
          <>
          <NewsletterButton disabled={emailMode === "off"} />
          <a href="/admin/subscribers/export" download className={buttonStyles({ variant: "outline", size: "sm" })}>
            <Download className="size-4" aria-hidden /> Export CSV
          </a>
          </>
        }
      />
      {emailMode === "preview" && <p className="mb-4 rounded-xl bg-sky-50 px-4 py-3 text-sm text-ink-700">Development mode: emails are saved as files on the server (.mail folder), not sent.</p>}
      {campaigns.length > 0 && (
        <Panel title="Sent newsletters" className="mb-6">
          <ul className="divide-y divide-ink-100 text-sm">
            {campaigns.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 py-2">
                <strong>{c.subject}</strong>
                <span className="text-ink-500">{c.locale === "all" ? "All" : c.locale.toUpperCase()} · {dateFormat.format(new Date(c.createdAt))} · {c.status === "sent" ? `${c.delivered} delivered${c.failed ? `, ${c.failed} failed` : ""}` : `sending to ${c.recipients}…`}</span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
      <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink-50 text-xs text-ink-500 uppercase">
            <tr>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Language</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {subscribers.map((subscriber) => (
              <tr key={subscriber.id}>
                <td className="px-4 py-3 font-medium">{subscriber.email}</td>
                <td className="px-4 py-3 uppercase">{subscriber.locale}</td>
                <td className="px-4 py-3">{dateFormat.format(new Date(subscriber.createdAt))}</td>
                <td className="px-4 py-3">
                  <StatusBadge tone={subscriber.active ? "active" : "inactive"}>{subscriber.active ? "Subscribed" : "Unsubscribed"}</StatusBadge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <form action={setSubscriberActiveAction.bind(null, subscriber.id, !subscriber.active)}>
                      <SubmitButton variant="ghost">{subscriber.active ? "Unsubscribe" : "Resubscribe"}</SubmitButton>
                    </form>
                    <form>
                      <ConfirmButton message={`Delete ${subscriber.email}? This cannot be undone.`} formAction={deleteSubscriberAction.bind(null, subscriber.id)} className="text-danger">
                        <Trash2 className="size-4" aria-label="Delete" />
                      </ConfirmButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {subscribers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-500">No subscribers yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
