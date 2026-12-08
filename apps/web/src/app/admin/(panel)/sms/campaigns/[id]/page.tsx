import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/auth/guard";
import { isUuid } from "@/cms/admin-store";
import { getSmsCampaign } from "@/cms/sms-store";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { cn } from "@/lib/cn";
import { longDate } from "../../../giving-labels";

export const metadata = { title: "SMS campaign" };

const tones: Record<string, string> = { delivered: "bg-success/10 text-success", sent: "bg-sky-100 text-ink-800", queued: "bg-ink-100 text-ink-600", failed: "bg-danger/10 text-danger" };

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("sms:send");
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const c = await getSmsCampaign(id);
  const counts = c.messages.reduce<Record<string, number>>((all, m) => ({ ...all, [m.status]: (all[m.status] ?? 0) + 1 }), {});
  return (
    <>
      <PageHeader eyebrow={<Link href="/admin/sms" className="hover:underline">← Bulk SMS</Link>} title={c.title} description={`${c.status} · ${longDate(c.createdAt)} · ${c.segments} SMS per contact · via ${c.provider}${c.senderId ? ` as “${c.senderId}”` : ""}`} />
      <Panel title="Message" className="mb-6"><p className="whitespace-pre-line text-sm">{c.body}</p></Panel>
      <Panel title="Delivery" description={Object.entries(counts).map(([status, n]) => `${n} ${status}`).join(" · ")}>
        <ul className="divide-y divide-ink-100 text-sm">
          {c.messages.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-2">
              <span className="font-mono">+{m.phone}</span>
              <span className="min-w-0 flex-1 truncate text-ink-500">{m.body}</span>
              {m.error && <span className="text-xs text-danger">{m.error}</span>}
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold capitalize", tones[m.status])}>{m.status}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
