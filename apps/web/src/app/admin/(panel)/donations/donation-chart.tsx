import { Panel } from "@/components/admin/panel";
import type { ReportRow } from "@/lib/api-types";
import { TrendChart } from "../reports/trend-chart";
import { monthlyUsdRows } from "./format";

/** Confirmed gifts per month, all in USD (mobile money converted at the published rate). */
export function DonationChart({ rows }: { rows: ReportRow[] }) {
  return (
    <Panel title="Donations per month (USD)" className="min-w-0">
      <div className="min-w-0 overflow-x-auto">
        <TrendChart rows={monthlyUsdRows(rows)} currency="USD" />
      </div>
    </Panel>
  );
}
