import { CheckCircle2, Clock, XCircle } from "lucide-react";
import type { ContactReply } from "@/lib/api-types";

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });

const delivery = {
  sent: { label: "Delivered", Icon: CheckCircle2, tone: "text-success" },
  queued: { label: "Sending (retried automatically)", Icon: Clock, tone: "text-accent-700" },
  failed: { label: "Not delivered", Icon: XCircle, tone: "text-danger" },
} as const;

/** Who answered, when, what was said, and whether the email reached the sender. */
export function ReplyHistory({ replies }: { replies: ContactReply[] }) {
  if (replies.length === 0) return null;
  return (
    <section aria-label="Replies" className="space-y-2">
      <h3 className="text-caption font-semibold tracking-wide text-ink-500 uppercase">Replies ({replies.length})</h3>
      <ul className="space-y-2">
        {replies.map((reply) => {
          const { label, Icon, tone } = delivery[reply.delivery];
          return (
            <li key={reply.id} className="rounded-lg border border-ink-100 bg-ink-50/50 p-3">
              <p className="flex flex-wrap items-center gap-x-2 text-caption text-ink-600">
                <span className="font-semibold text-ink-800">{reply.sentBy ?? "Former staff member"}</span>
                <span>{timeFormat.format(new Date(reply.createdAt))}</span>
                <span className={`ml-auto inline-flex items-center gap-1 font-semibold ${tone}`}><Icon className="size-3.5" aria-hidden /> {label}</span>
              </p>
              <p className="mt-1 text-caption font-semibold text-ink-700">{reply.subject}</p>
              <p className="mt-1 whitespace-pre-line text-body text-ink-800">{reply.body}</p>
              {reply.delivery !== "sent" && reply.error && <p className="mt-1 text-caption text-danger">Last error: {reply.error}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
