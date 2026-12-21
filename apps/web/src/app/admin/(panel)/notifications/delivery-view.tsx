import { Inbox, MailWarning, RefreshCw, Send, TimerReset } from "lucide-react";
import { ActionButton } from "@/components/admin/action-button";
import { EmptyList } from "@/components/admin/empty-list";
import { StatusBadge, type BadgeTone } from "@/components/admin/status-badge";
import { UrlPagination } from "@/components/ui/url-pagination";
import { getDeliveryHealth, listDelivery } from "@/cms/notifications-store";
import { timeAgo } from "@/lib/notification-types";
import { retryAllDeadAction, retryMessageAction } from "./actions";
import { DeliveryFilters } from "./delivery-filters";
import { SummaryCard } from "./summary-card";

type Params = Record<string, string | undefined>;

const tones: Record<string, BadgeTone> = { sent: "succeeded", queued: "pending", sending: "pending", failed: "failed", dead: "failed", skipped: "closed" };

/** Delivery monitor for finance and admins: health numbers, then every email and SMS with its status and error. */
export async function DeliveryView({ params, canRetry }: { params: Params; canRetry: boolean }) {
  const [health, data] = await Promise.all([getDeliveryHealth(), listDelivery({ status: params.status, channel: params.channel, q: params.q, page: params.page, pageSize: params.pageSize })]);
  const heartbeat = health.lastHeartbeat ? timeAgo(health.lastHeartbeat) : "never";
  return (
    <>
      {health.configProblems.length > 0 && (
        <p role="alert" className="mb-3 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-caption text-ink-900"><MailWarning className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />{health.configProblems.join(" ")}</p>
      )}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard icon={Send} label="Sent, last 24 h" value={health.sent24h} hint={`Sender last ran ${heartbeat}`} tone="bg-success/10 text-success" />
        <SummaryCard icon={Inbox} label="Waiting" value={health.queued} hint={health.oldestDueMinutes ? `Oldest ${health.oldestDueMinutes} min` : "Nothing overdue"} tone="bg-brand-50 text-brand-700" />
        <SummaryCard icon={TimerReset} label="Sending now" value={health.sending} tone="bg-sky-100 text-ink-800" />
        <SummaryCard icon={MailWarning} label="Undelivered" value={health.dead} hint="Gave up after retries" tone="bg-danger/10 text-danger" />
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <DeliveryFilters params={params} />
        {canRetry && health.dead > 0 && <ActionButton action={retryAllDeadAction} success="Undelivered messages queued again" variant="outline" className="ml-auto h-9 px-3 text-caption"><RefreshCw className="size-4" aria-hidden /> Retry all undelivered</ActionButton>}
      </div>
      {data.items.length === 0 ? <EmptyList icon={Inbox} title="No messages" description="Emails and SMS sent by the platform are listed here." filtered={Boolean(params.status || params.channel || params.q)} clearHref="/admin/notifications?tab=delivery" /> : (
        <>
          <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
            <table className="w-full min-w-[44rem] text-left text-caption">
              <thead className="border-b border-ink-100 bg-ink-50/60 text-ink-600">
                <tr>{["Recipient", "Type", "Channel", "Status", "Tries", "When", ""].map((h) => <th key={h} scope="col" className="px-3 py-2 font-semibold">{h || <span className="sr-only">Actions</span>}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {data.items.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-ink-50/60">
                    <td className="max-w-56 truncate px-3 py-2 text-ink-800">{row.recipient}</td>
                    <td className="px-3 py-2 text-ink-700">{row.kind}</td>
                    <td className="px-3 py-2 uppercase text-ink-600">{row.channel}</td>
                    <td className="px-3 py-2"><StatusBadge tone={tones[row.status] ?? "closed"}>{row.status === "dead" ? "undelivered" : row.status}</StatusBadge>{row.lastError && <span className="mt-1 block max-w-64 text-ink-500">{row.lastError}</span>}</td>
                    <td className="px-3 py-2 tabular-nums text-ink-600">{row.attempts}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-ink-600">{timeAgo(row.sentAt ?? row.createdAt)}</td>
                    <td className="px-3 py-2 text-right">{canRetry && row.status === "dead" && <ActionButton action={retryMessageAction.bind(null, row.id)} success="Queued again" look="icon" label="Retry now"><RefreshCw className="size-4" aria-hidden /></ActionButton>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <UrlPagination params={params} page={data.page} pageSize={data.pageSize} total={data.total} />
        </>
      )}
    </>
  );
}
