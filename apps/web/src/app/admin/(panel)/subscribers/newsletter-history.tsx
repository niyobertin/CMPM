import { Mail } from "lucide-react";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatusBadge } from "@/components/admin/status-badge";
import type { NewsletterCampaignRow } from "@/lib/api-types";
import { NewsletterPreviewButton } from "./newsletter-preview";

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Kigali" });
const audienceLabels: Record<string, string> = { all: "All subscribers", en: "English", fr: "French", sw: "Swahili", rw: "Kinyarwanda" };

/** Every newsletter sent, newest first, with who received it and how delivery went. */
export function NewsletterHistory({ campaigns, filtered }: { campaigns: NewsletterCampaignRow[]; filtered?: boolean }) {
  if (campaigns.length === 0 && filtered) return <p className="rounded-xl border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">No newsletters were sent in this period.</p>;
  if (campaigns.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">
        <Mail className="mx-auto mb-2 size-6 text-ink-400" aria-hidden />
        No newsletters sent yet. Use “New newsletter” to write the first one.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
      <table className="w-full whitespace-nowrap min-w-[720px] text-left text-body">
        <thead className="bg-ink-50 text-caption text-ink-500 uppercase">
          <tr>
            <NumberHeader />
            <th className="px-4 py-3">Subject</th>
            <th className="px-4 py-3">Sent to</th>
            <th className="px-4 py-3">Sent</th>
            <th className="px-4 py-3 text-right">Recipients</th>
            <th className="px-4 py-3 text-right">Delivered</th>
            <th className="px-4 py-3 text-right">Failed</th>
            <th className="px-4 py-3"><span className="sr-only">View</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {campaigns.map((c, i) => <CampaignRow key={c.id} campaign={c} n={i + 1} />)}
        </tbody>
      </table>
    </div>
  );
}

function CampaignRow({ campaign: c, n }: { campaign: NewsletterCampaignRow; n: number }) {
  const sending = c.status !== "sent";
  return (
    <tr>
      <RowNumber n={n} />
      <td className="px-4 py-3">
        <p className="font-semibold text-ink-900">{c.subject}</p>
        {sending && <StatusBadge tone="pending">Sending…</StatusBadge>}
      </td>
      <td className="px-4 py-3 text-ink-700">{audienceLabels[c.locale] ?? c.locale}</td>
      <td className="px-4 py-3 text-ink-700">
        {timeFormat.format(new Date(c.sentAt ?? c.createdAt))}
        {c.sentBy && <span className="block text-caption text-ink-500">by {c.sentBy}</span>}
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{c.recipients}</td>
      <td className="px-4 py-3 text-right tabular-nums text-success">{c.delivered}</td>
      <td className={c.failed ? "px-4 py-3 text-right tabular-nums font-semibold text-danger" : "px-4 py-3 text-right tabular-nums text-ink-400"}>{c.failed}</td>
      <td className="px-4 py-3 text-right"><NewsletterPreviewButton subject={c.subject} body={c.body} /></td>
    </tr>
  );
}
