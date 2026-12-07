import type { Metadata } from "next";
import Link from "next/link";
import { Archive, MailOpen, Trash2 } from "lucide-react";
import { requirePermission } from "@/auth/guard";
import { listMessages, type ContactMessage } from "@/cms/inbox-store";
import { messageStatuses, type MessageStatus } from "@cmp/shared/enums";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { SubmitButton } from "@/components/admin/submit-button";
import { cn } from "@/lib/cn";
import { deleteMessageAction, setMessageStatusAction } from "./actions";

export const metadata: Metadata = { title: "Contact messages" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });
const filters: { label: string; status?: MessageStatus }[] = [{ label: "All" }, ...messageStatuses.map((status) => ({ label: status[0].toUpperCase() + status.slice(1), status }))];

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("inbox:read");
  const { status } = await searchParams;
  const current = messageStatuses.find((s) => s === status);
  const messages = await listMessages(current);

  return (
    <>
      <PageHeader title="Contact messages" description="Enquiries sent from the Contact page. Reply by email; mark them read or archive them when handled." />
      <nav aria-label="Filter messages" className="mb-4 flex gap-2">
        {filters.map((filter) => (
          <Link
            key={filter.label}
            href={filter.status ? `/admin/messages?status=${filter.status}` : "/admin/messages"}
            className={cn("rounded-full px-3 py-1 text-sm font-semibold", filter.status === current ? "bg-ink-900 text-white" : "bg-white text-ink-600 hover:bg-ink-100")}
          >
            {filter.label}
          </Link>
        ))}
      </nav>
      {messages.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">No messages.</p>
      ) : (
        <ul className="space-y-3">
          {messages.map((message) => (
            <MessageCard key={message.id} message={message} />
          ))}
        </ul>
      )}
    </>
  );
}

function MessageCard({ message }: { message: ContactMessage }) {
  return (
    <li className="rounded-xl border border-ink-100 bg-white p-4 shadow-xs sm:p-5">
      <details open={message.status === "new"}>
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
          <StatusBadge tone={message.status}>{message.status}</StatusBadge>
          <span className="font-semibold">{message.name}</span>
          <span className="text-sm text-ink-500">· {message.subject}</span>
          <span className="ml-auto text-xs text-ink-500">{timeFormat.format(new Date(message.createdAt))}</span>
        </summary>
        <div className="mt-3 space-y-3 border-t border-ink-100 pt-3 text-sm">
          <p className="whitespace-pre-line text-ink-800">{message.message}</p>
          <p className="text-ink-600">
            <a href={`mailto:${message.email}?subject=${encodeURIComponent("Re: " + message.subject)}`} className="font-semibold text-brand-700 hover:underline">{message.email}</a>
            {message.phone && <> · <a href={`tel:${message.phone}`} className="hover:underline">{message.phone}</a></>}
            <span className="ml-2 text-xs uppercase">Language: {message.locale}</span>
          </p>
          <MessageActions message={message} />
        </div>
      </details>
    </li>
  );
}

function MessageActions({ message }: { message: ContactMessage }) {
  return (
    <div className="flex flex-wrap gap-2">
      {message.status !== "read" && (
        <form action={setMessageStatusAction.bind(null, message.id, "read")}>
          <SubmitButton variant="ghost"><MailOpen className="size-4" aria-hidden /> Mark read</SubmitButton>
        </form>
      )}
      {message.status !== "archived" && (
        <form action={setMessageStatusAction.bind(null, message.id, "archived")}>
          <SubmitButton variant="ghost"><Archive className="size-4" aria-hidden /> Archive</SubmitButton>
        </form>
      )}
      <form>
        <ConfirmButton message="Delete this message permanently?" formAction={deleteMessageAction.bind(null, message.id)} className="text-danger">
          <Trash2 className="size-4" aria-hidden /> Delete
        </ConfirmButton>
      </form>
    </div>
  );
}
