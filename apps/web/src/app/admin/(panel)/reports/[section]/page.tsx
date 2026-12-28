import type { Metadata } from "next";
import { Download, FileBarChart } from "lucide-react";
import { notFound } from "next/navigation";
import { requirePermission } from "@/auth/guard";
import { filterQuery, getReportTable } from "@/cms/giving-store";
import { EmptyList } from "@/components/admin/empty-list";
import { PageHeader } from "@/components/admin/page-header";
import { QueryFilters } from "@/components/admin/query-filters";
import { TabBar } from "@/components/admin/tab-bar";
import { PrintButton } from "@/components/donate/print-button";
import { buttonStyles } from "@/components/ui/button";
import { UrlPagination } from "@/components/ui/url-pagination";
import { readPage } from "@/lib/pagination";
import { giftFields, giftFilterKeys, statusField } from "../filters";
import { ReportTable } from "../report-table";
import { pickView, reportSections } from "../sections";

type Props = { params: Promise<{ section: string }>; searchParams: Promise<Record<string, string | undefined>> };

const findSection = (id: string) => (Object.hasOwn(reportSections, id) ? reportSections[id] : null);

/** Where the individual records behind a view can be downloaded from. */
const recordExports: Record<string, string> = { donors: "/admin/donations/export", months: "/admin/donations/export", "in-kind": "/admin/gifts/export" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: findSection((await params).section)?.title ?? "Reports" };
}

export default async function ReportSectionPage({ params, searchParams }: Props) {
  await requirePermission("donations:read");
  const [{ section: id }, query] = await Promise.all([params, searchParams]);
  const section = findSection(id);
  if (!section) notFound();
  const [viewId, view] = pickView(section, query.view);
  const asked = readPage(query);
  const search = { ...(view.dated ? query : {}), q: view.searchable ? query.q : undefined, status: view.statuses ? query.status : undefined };
  const table = await getReportTable(filterQuery({ ...search, view: viewId, page: String(asked.page), pageSize: String(asked.pageSize) }, ["view", "page", "pageSize", "q", "status", ...giftFilterKeys]));
  const fields = [...(view.dated ? giftFields : []), ...(view.statuses ? [statusField(view.statuses)] : [])];
  const tabs = Object.entries(section.views).map(([key, { label }]) => ({ id: key, label, href: `/admin/reports/${id}${filterQuery({ ...query, view: key }, ["view", ...giftFilterKeys])}` }));
  const records = recordExports[viewId];

  return (
    <>
      <PageHeader
        title={section.title}
        description={view.description}
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <a href={`/admin/reports/${id}/export${filterQuery({ ...query, view: viewId }, ["view", "q", "status", ...giftFilterKeys])}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden /> Excel (CSV)
            </a>
            {records && !query.purpose && (
              <a href={`${records}${records.includes("donations") ? filterQuery({ ...query, status: "succeeded" }, ["from", "to", "method", "status"]) : ""}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
                <Download className="size-4" aria-hidden /> Every gift (CSV)
              </a>
            )}
            <PrintButton label="Print / PDF" />
          </div>
        }
      />
      {tabs.length > 1 && <div className="print:hidden"><TabBar tabs={tabs} active={viewId} label="Report view" /></div>}
      {(view.dated || view.searchable || view.statuses) && <QueryFilters params={query} fields={fields} dates={view.dated} search={view.searchable} placeholder={`Search ${view.columns[0].label.toLowerCase()}`} className="print:hidden" />}
      {table.total === 0 ? <EmptyList icon={FileBarChart} title="Nothing to report" description="No figures match these filters yet." /> : <ReportTable view={view} rows={table.rows} offset={(table.page - 1) * table.pageSize} />}
      <div className="print:hidden"><UrlPagination params={query} page={table.page} pageSize={table.pageSize} total={table.total} /></div>
    </>
  );
}
