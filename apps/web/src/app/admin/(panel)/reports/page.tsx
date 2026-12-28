import type { Metadata } from "next";
import { Download } from "lucide-react";
import { requirePermission } from "@/auth/guard";
import { filterQuery, getReport } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { QueryFilters } from "@/components/admin/query-filters";
import { PrintButton } from "@/components/donate/print-button";
import { buttonStyles } from "@/components/ui/button";
import type { ReportRow } from "@/lib/api-types";
import { formatGiftUsd, monthlyUsdRows, usdRows } from "../donations/format";
import { methodLabels, purposeLabels } from "../giving-labels";
import { BarList } from "./bar-list";
import { giftFields, giftFilterKeys } from "./filters";
import { SummaryCards } from "./summary-cards";
import { TrendChart } from "./trend-chart";

export const metadata: Metadata = { title: "Reports" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

const bars = (rows: ReportRow[], labels: Record<string, string>) =>
  usdRows(rows).map((row) => ({ label: labels[row.key ?? ""] ?? row.key ?? "—", value: Number(row.total), display: formatGiftUsd(Number(row.total), "USD"), hint: `${row.count} gifts` }));

export default async function ReportsPage({ searchParams }: Props) {
  await requirePermission("donations:read");
  const params = await searchParams;
  const query = filterQuery(params, giftFilterKeys);
  const report = await getReport(query);

  return (
    <>
      <PageHeader
        title="Summary"
        actions={
          <div className="flex flex-wrap gap-2 print:hidden">
            <a href={`/admin/reports/summary/export${query}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden /> Excel (CSV)
            </a>
            <PrintButton label="Print / PDF" />
          </div>
        }
      />
      <QueryFilters params={params} fields={giftFields} dates search={false} className="print:hidden" />
      <SummaryCards report={report} />
      <Panel title="Donations per month (USD)" className="mb-4 min-w-0">
        <div className="min-w-0 overflow-x-auto">
          <div className="min-w-[30rem]">
            <TrendChart rows={monthlyUsdRows(report.byMonth)} currency="USD" formatAmount={formatGiftUsd} />
          </div>
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="By channel"><BarList bars={bars(report.byMethod, methodLabels)} /></Panel>
        <Panel title="By purpose"><BarList bars={bars(report.byPurpose, purposeLabels)} /></Panel>
      </div>
    </>
  );
}
