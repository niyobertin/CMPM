import type { Metadata } from "next";
import Link from "next/link";
import { History, LogIn, PenLine, Users } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { pageFromParams } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import { EmptyRow } from "@/components/admin/empty-list";
import { requirePermission } from "@/auth/guard";
import { listAudit } from "@/cms/inbox-store";
import { PageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Audit log" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "medium", timeZone: "Africa/Kigali" });

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission("audit:read");
  const params = await searchParams;
  const record = /^[0-9a-f-]{36}$/i.test(params.entityId ?? "") ? params.entityId : undefined;
  const all = await listAudit(300, record);
  const events = applyListView(all, await readListView(params), (e) => e.createdAt);
  const signIns = events.filter((e) => ["login", "login_failed", "logout"].includes(e.action)).length;
  const people = new Set(events.map((e) => e.userName).filter(Boolean)).size;
  const { shown, page, pageSize, offset } = pageFromParams(events, params);
  return (
    <>
      <PageHeader title="Audit log" description={record ? "Showing the history of one record." : undefined} actions={record && <Link href="/admin/audit" className="text-body font-semibold text-brand-700 hover:underline">Show everything</Link>} />
      <StatGrid>
        <StatCard icon={History} label="Events" value={events.length} />
        <StatCard icon={LogIn} label="Sign-ins" value={signIns} tone="sky" />
        <StatCard icon={PenLine} label="Changes" value={events.length - signIns} tone="accent" />
        <StatCard icon={Users} label="People" value={people} tone="ink" />
      </StatGrid>
      <ListControls params={params} shown={events.length} total={all.length} />
      <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
        <table className="w-full whitespace-nowrap text-left text-body">
          <thead className="bg-ink-50 text-caption text-ink-500 uppercase">
            <tr>
              <NumberHeader />
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Who</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {shown.map((event, i) => (
              <tr key={event.id}>
                <RowNumber n={offset + i + 1} />
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-500">{timeFormat.format(new Date(event.createdAt))}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{event.userName ?? "—"}</td>
                <td className="px-4 py-2.5 whitespace-nowrap"><code className="rounded bg-ink-100 px-1.5 py-0.5 text-caption">{event.action}</code></td>
                <td className="px-4 py-2.5">{event.summary}</td>
              </tr>
            ))}
            {events.length === 0 && <EmptyRow colSpan={5} icon={History} title="Nothing recorded yet" description="Sign-ins and changes made in the dashboard are listed here." filtered={all.length > 0} clearHref="/admin/audit" />}
          </tbody>
        </table>
      </div>
      <UrlPagination params={params} page={page} pageSize={pageSize} total={events.length} />
    </>
  );
}
