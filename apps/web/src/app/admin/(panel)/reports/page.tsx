import type { Metadata } from "next";
import { cn } from "@/lib/cn";
import { Download } from "lucide-react";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { listEntries } from "@/cms/admin-store";
import { filterQuery, getReport } from "@/cms/giving-store";
import type { ReportRow } from "@/lib/api-types";
import { inputClass } from "@/components/admin/controls";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { PrintButton } from "@/components/donate/print-button";
import { buttonStyles } from "@/components/ui/button";
import { methodLabels, purposeLabels } from "../giving-labels";
import { formatGiftUsd, monthlyUsdRows, usdRows } from "../donations/format";
import { SponsorOverview } from "../dashboard/sponsor-overview";
import { CampaignProgress, campaignNamer } from "./campaign-progress";
import { TrendChart } from "./trend-chart";

export const metadata: Metadata = { title: "Reports" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function ReportsPage({ searchParams }: Props) {
  await requirePermission("donations:read");
  const params = await searchParams;
  const query = filterQuery(params, ["from", "to"]);
  const [report, campaigns] = await Promise.all([getReport(query), listEntries("campaigns")]);

  return (
    <>
      <PageHeader
        title="Reports"
        actions={
          <div className="flex gap-2 print:hidden">
            <a href={`/admin/donations/export${filterQuery({ ...params, status: "succeeded" }, ["from", "to", "status"])}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden /> Excel (CSV)
            </a>
            <a href="/admin/gifts/export" download className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden /> Gifts (CSV)
            </a>
            <PrintButton label="Print / PDF" />
          </div>
        }
      />
      <form className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <label className="flex items-center gap-1.5 text-caption font-semibold text-ink-600">From <input type="date" name="from" defaultValue={params.from} className={`${inputClass} h-10 w-40`} /></label>
        <label className="flex items-center gap-1.5 text-caption font-semibold text-ink-600">To <input type="date" name="to" defaultValue={params.to} className={`${inputClass} h-10 w-40`} /></label>
        <button className={buttonStyles({ size: "sm", className: "h-10" })}>Apply</button>
      </form>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {report.totals.length > 0 && usdRows(report.totals).map((row) => (
          <Total key={row.key} label="Total (USD)" value={formatGiftUsd(Number(row.total), "USD")} sub={`${row.count} gifts`} />
        ))}
        {report.totals.length === 0 && <Total label="Total (USD)" value="—" sub="No confirmed gifts in this period" />}
        <Total label="Awaiting confirmation" value={String(report.pendingCount)} sub="Pending donations (all dates)" />
      </div>
      {report.sponsors && <div className="mb-6"><SponsorOverview metrics={report.sponsors} /></div>}
      <div className="mb-6">
        <Panel title="Trend: USD per month"><TrendChart rows={monthlyUsdRows(report.byMonth)} currency="USD" /></Panel>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Breakdown title="Top donors" rows={report.byDonor} label={(key) => key ?? "—"} />
        <ChildBreakdown rows={report.byStudent} />
        <Breakdown title="By month" rows={report.byMonth} label={(key) => key ?? "—"} />
        <Breakdown title="By channel" rows={report.byMethod} label={(key) => methodLabels[key ?? ""] ?? key ?? "—"} />
        <Breakdown title="By purpose" rows={report.byPurpose} label={(key) => purposeLabels[key ?? ""] ?? key ?? "—"} />
        <CampaignProgress campaigns={campaigns} totals={report.campaignTotals} />
        <Breakdown title="By campaign (this period)" rows={report.byCampaign} label={campaignNamer(campaigns)} />
        <Panel title="In-kind gifts (estimated values, not cash)">
          <table className="w-full text-body">
            <thead className="text-left text-caption text-ink-500 uppercase"><tr><th className="py-2">Status</th><th>Gifts</th><th>Received qty</th><th className="text-right">Estimated (USD)</th></tr></thead>
            <tbody className="divide-y divide-ink-100">
              {report.gifts.map((g) => <tr key={g.key}><td className="py-2 capitalize">{g.key}</td><td>{g.count}</td><td>{g.received}</td><td className="text-right tabular-nums">{formatGiftUsd(Number(g.estimated), "RWF")}</td></tr>)}
            </tbody>
          </table>
          {report.gifts.length === 0 && <p className="py-4 text-body text-ink-500">No gifts yet.</p>}
        </Panel>
      </div>
    </>
  );
}

function Total({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
      <p className="text-body font-semibold text-ink-600">{label}</p>
      <p className={cn("mt-1 font-extrabold whitespace-nowrap tabular-nums", value.length > 9 ? "text-title" : "text-metric")}>{value}</p>
      <p className="text-caption text-ink-500">{sub}</p>
    </div>
  );
}

function Breakdown({ title, rows, label }: { title: string; rows: ReportRow[]; label: (key: string | null) => string }) {
  const usd = usdRows(rows);
  return (
    <Panel title={title}>
      <table className="w-full text-body">
        <tbody className="divide-y divide-ink-100">
          {usd.map((row) => (
            <tr key={`${row.key}-${row.currency}`}>
              <td className="py-2">{label(row.key)}</td>
              <td className="py-2 text-ink-500">{row.count}</td>
              <td className="py-2 text-right font-semibold tabular-nums">{formatGiftUsd(Number(row.total), "USD")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {usd.length === 0 && <p className="py-4 text-body text-ink-500">No confirmed gifts.</p>}
    </Panel>
  );
}

function ChildBreakdown({ rows }: { rows: { key: string; goal: string; gifts: string; allocated: string }[] }) {
  return (
    <Panel title="Sponsored children (USD)">
      <table className="w-full text-body">
        <thead className="text-left text-caption text-ink-500 uppercase"><tr><th className="py-2">Child</th><th className="text-right">Gifts</th><th className="text-right">From fund</th><th className="text-right">Goal</th><th className="text-right">%</th></tr></thead>
        <tbody className="divide-y divide-ink-100">
          {rows.map((row) => {
            const received = Number(row.gifts) + Number(row.allocated);
            const goal = Number(row.goal);
            return (
              <tr key={row.key}>
                <td className="py-2">{row.key}</td>
                <td className="text-right tabular-nums">{formatMoney(Number(row.gifts), "USD")}</td>
                <td className="text-right tabular-nums">{formatMoney(Number(row.allocated), "USD")}</td>
                <td className="text-right tabular-nums">{formatMoney(goal, "USD")}</td>
                <td className="text-right font-semibold tabular-nums">{goal > 0 ? Math.min(100, Math.round((received / goal) * 100)) : 0}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && <p className="py-4 text-body text-ink-500">No children yet.</p>}
    </Panel>
  );
}
