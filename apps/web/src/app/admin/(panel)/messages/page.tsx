import type { Metadata } from "next";
import { Archive, Inbox, MailOpen, MessageSquare, Trash2 } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { pageFromParams } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import { EmptyList } from "@/components/admin/empty-list";
import { en } from "@/i18n/dictionaries/en";
import { requirePermission } from "@/auth/guard";
import { listMessages, listReplies, type ContactMessage } from "@/cms/inbox-store";
import { messageStatuses, type MessageStatus } from "@cmp/shared/enums";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { deleteMessageAction, setMessageStatusAction } from "./actions";
import { ActionButton } from "@/components/admin/action-button";
import { ReplyButton } from "./reply-button";
import { ReplyHistory } from "./reply-history";

export const metadata: Metadata = { title: "Contact messages" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

/** The topic as the sender chose it on the Contact page (English label), not its internal code. */
function subjectLabel(subject: string): string {
  return (en.forms.subjects as Record<string, string>)[subject] ?? subject;
}

export default async function MessagesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission("inbox:read");
  const params = await searchParams;
  const current = messageStatuses.find((s) => s === params.status);
  const inPeriod = applyListView(await listMessages(), await readListView(params), (m) => m.createdAt);
  const messages = current ? inPeriod.filter((m) => m.status === current) : inPeriod;
  const count = (s: MessageStatus) => inPeriod.filter((m) => m.status === s).length;
  const { shown, page, pageSize, offset } = pageFromParams(messages, params);

  return (
    <>
      <PageHeader title="Contact messages" />
      <StatGrid>
        <StatCard icon={MessageSquare} label="Messages" value={inPeriod.length} />
        <StatCard icon={Inbox} label="New" value={count("new")} tone={count("new") ? "accent" : "ink"} />
        <StatCard icon={MailOpen} label="Read" value={count("read")} tone="sky" />
        <StatCard icon={Archive} label="Archived" value={count("archived")} tone="ink" />
      </StatGrid>
      <ListControls params={params} statuses={messageStatuses.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} shown={messages.length} total={inPeriod.length} dateLabel="received" />
      {messages.length === 0 ? (
        <EmptyList icon={Inbox} title="No messages yet" description="Enquiries sent from the website's Contact page will land here." filtered={Boolean(current || params.period)} clearHref="/admin/messages" />
      ) : (
        <>
          <ul className="space-y-3">
            {shown.map((message, i) => (
              <MessageCard key={message.id} message={message} n={offset + i + 1} />
            ))}
          </ul>
          <UrlPagination params={params} page={page} pageSize={pageSize} total={messages.length} />
        </>
      )}
    </>
  );
}

async function MessageCard({ message, n }: { message: ContactMessage; n: number }) {
  const replies = await listReplies(message.id);
  return (
    <li className="rounded-xl border border-ink-100 bg-white p-4 shadow-xs sm:p-5">
      <details open={message.status === "new"}>
        <summary className="flex cursor-pointer list-none items-center gap-3 whitespace-nowrap">
          <span className="w-6 text-caption font-semibold text-ink-400 tabular-nums">{n}</span>
          <StatusBadge tone={message.status}>{message.status}</StatusBadge>
          <span className="font-semibold">{message.name}</span>
          <span className="min-w-0 truncate text-body text-ink-500">· {subjectLabel(message.subject)}</span>
          <span className="ml-auto shrink-0 text-caption text-ink-500">{timeFormat.format(new Date(message.createdAt))}</span>
        </summary>
        <div className="mt-3 space-y-3 border-t border-ink-100 pt-3 text-body">
          <p className="whitespace-pre-line text-ink-800">{message.message}</p>
          <p className="text-ink-600">
            <a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${subjectLabel(message.subject)} (CMP International)`)}`} className="font-semibold text-brand-700 hover:underline">{message.email}</a>
            {message.phone && <> · <a href={`tel:${message.phone}`} className="hover:underline">{message.phone}</a></>}
            <span className="ml-2 text-caption uppercase">Language: {message.locale}</span>
          </p>
          <ReplyHistory replies={replies} />
          <MessageActions message={message} />
        </div>
      </details>
    </li>
  );
}

function MessageActions({ message }: { message: ContactMessage }) {
  return (
    <div className="flex flex-wrap gap-2">
      <ReplyButton id={message.id} name={message.name} email={message.email} subject={subjectLabel(message.subject)} />
      {message.status !== "read" && (
        <ActionButton action={setMessageStatusAction.bind(null, message.id, "read")} success="Marked as read."><MailOpen className="size-4" aria-hidden /> Mark read</ActionButton>
      )}
      {message.status !== "archived" && (
        <ActionButton action={setMessageStatusAction.bind(null, message.id, "archived")} success="Message archived."><Archive className="size-4" aria-hidden /> Archive</ActionButton>
      )}
      <form>
        <ConfirmButton message="Delete this message permanently?" successMessage="Message deleted." formAction={deleteMessageAction.bind(null, message.id)} className="text-danger">
          <Trash2 className="size-4" aria-hidden /> Delete
        </ConfirmButton>
      </form>
    </div>
  );
}
