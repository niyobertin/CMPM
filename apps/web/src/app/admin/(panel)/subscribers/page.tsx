import type { Metadata } from "next";
import { Download, Trash2 } from "lucide-react";
import { requirePermission } from "@/auth/guard";
import { listSubscribers } from "@/cms/inbox-store";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { SubmitButton } from "@/components/admin/submit-button";
import { buttonStyles } from "@/components/ui/button";
import { deleteSubscriberAction, setSubscriberActiveAction } from "./actions";

export const metadata: Metadata = { title: "Newsletter subscribers" };

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" });

export default async function SubscribersPage() {
  await requirePermission("inbox:read");
  const subscribers = await listSubscribers();
  const active = subscribers.filter((s) => s.active).length;

  return (
    <>
      <PageHeader
        title="Newsletter subscribers"
        description={`${active} active of ${subscribers.length}. Export the list to import it into your email tool.`}
        actions={
          <a href="/admin/subscribers/export" download className={buttonStyles({ variant: "outline", size: "sm" })}>
            <Download className="size-4" aria-hidden /> Export CSV
          </a>
        }
      />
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
