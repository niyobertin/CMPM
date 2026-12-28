import { listQuery } from "@/lib/list-page";
import { offsetOf } from "@/lib/list-pages";
import type { Metadata } from "next";
import Link from "next/link";
import { History, LogIn, PenLine, Users } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { readListView } from "@/lib/list-view";
import { UrlPagination } from "@/components/ui/url-pagination";
import { EmptyRow } from "@/components/admin/empty-list";
import { requirePermission } from "@/auth/guard";
import { listAuditPage } from "@/cms/inbox-store";
import { PageHeader } from "@/components/admin/page-header";

export const metadata: Metadata = { title: "Audit log" };

const timeFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "medium", timeZone: "Africa/Kigali" });

export default async function AuditPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission("audit:read");
  const params = await searchParams;
  const record = /^[0-9a-f-]{36}$/i.test(params.entityId ?? "") ? params.entityId : undefined;
  const list = await listAuditPage(listQuery(params, await readListView(params), { status: undefined, entityId: record }));
  const offset = offsetOf(list);
  return (
    <>
      <PageHeader title="Audit log" description={record ? "Showing the history of one record." : undefined} actions={record && <Link href="/admin/audit" className="text-body font-semibold text-brand-700 hover:underline">Show everything</Link>} />
      <StatGrid>
        <StatCard icon={History} label="Events" value={list.total} />
        <StatCard icon={LogIn} label="Sign-ins" value={list.signIns} tone="sky" />
        <StatCard icon={PenLine} label="Changes" value={list.total - list.signIns} tone="accent" />
        <StatCard icon={Users} label="People" value={list.people} tone="ink" />
      </StatGrid>
      <ListControls params={params} shown={list.total} total={list.all} />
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
            {list.items.map((event, i) => (
              <tr key={event.id}>
                <RowNumber n={offset + i + 1} />
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-500">{timeFormat.format(new Date(event.createdAt))}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{event.userName ?? "—"}</td>
                <td className="px-4 py-2.5 whitespace-nowrap"><code className="rounded bg-ink-100 px-1.5 py-0.5 text-caption">{event.action}</code></td>
                <td className="px-4 py-2.5">{event.summary}</td>
              </tr>
            ))}
            {list.total === 0 && <EmptyRow colSpan={5} icon={History} title="Nothing recorded yet" description="Sign-ins and changes made in the dashboard are listed here." filtered={list.all > 0} clearHref="/admin/audit" />}
          </tbody>
        </table>
      </div>
      <UrlPagination params={params} page={list.page} pageSize={list.pageSize} total={list.total} />
    </>
  );
}
