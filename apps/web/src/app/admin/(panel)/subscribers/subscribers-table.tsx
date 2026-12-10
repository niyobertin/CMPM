import { Trash2, Users } from "lucide-react";
import { EmptyRow } from "@/components/admin/empty-list";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatusBadge } from "@/components/admin/status-badge";
import type { Subscriber } from "@/lib/api-types";
import { deleteSubscriberAction, setSubscriberActiveAction } from "./actions";
import { ActionButton } from "@/components/admin/action-button";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" });

/** Everyone who signed up, with their language and whether they still get the newsletter. */
export function SubscribersTable({ subscribers, offset = 0, filtered }: { subscribers: Subscriber[]; offset?: number; filtered?: boolean }) {
  return (
      <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
        <table className="w-full whitespace-nowrap text-left text-body">
          <thead className="bg-ink-50 text-caption text-ink-500 uppercase">
            <tr>
              <NumberHeader />
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Language</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {subscribers.map((subscriber, i) => (
              <tr key={subscriber.id}>
                <RowNumber n={offset + i + 1} />
                <td className="px-4 py-3 font-medium">{subscriber.email}</td>
                <td className="px-4 py-3 uppercase">{subscriber.locale}</td>
                <td className="px-4 py-3">{dateFormat.format(new Date(subscriber.createdAt))}</td>
                <td className="px-4 py-3">
                  <StatusBadge tone={subscriber.active ? "active" : "inactive"}>{subscriber.active ? "Subscribed" : "Unsubscribed"}</StatusBadge>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <ActionButton action={setSubscriberActiveAction.bind(null, subscriber.id, !subscriber.active)} success={subscriber.active ? `${subscriber.email} unsubscribed.` : `${subscriber.email} subscribed again.`}>
                      {subscriber.active ? "Unsubscribe" : "Resubscribe"}
                    </ActionButton>
                    <form>
                      <ConfirmButton message={`Delete ${subscriber.email}? This cannot be undone.`} successMessage="Subscriber deleted." formAction={deleteSubscriberAction.bind(null, subscriber.id)} label={`Delete ${subscriber.email}`} className="text-danger">
                        <Trash2 className="size-4" aria-hidden />
                      </ConfirmButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
            {subscribers.length === 0 && <EmptyRow colSpan={6} icon={Users} title="No subscribers yet" description="People who sign up for the newsletter on the website will appear here." filtered={filtered} clearHref="/admin/subscribers" />}
          </tbody>
        </table>
      </div>
  );
}
