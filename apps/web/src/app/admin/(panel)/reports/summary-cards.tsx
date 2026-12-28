import { Clock, Gift, HeartHandshake, UserCheck, Users, Wallet } from "lucide-react";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import type { Report } from "@/lib/api-types";
import { formatGiftUsd, usdRows } from "../donations/format";
import { formatTotals } from "../sponsors/format";

/** Small cards: money received first, then sponsorship (agreed amounts are never added to donations). */
export function SummaryCards({ report }: { report: Report }) {
  const total = usdRows(report.totals)[0];
  const { sponsors, sponsorships } = report.sponsors ?? {};
  return (
    <StatGrid>
      <StatCard icon={Wallet} label="Received" value={formatGiftUsd(Number(total?.total ?? 0), "USD")} />
      <StatCard icon={Gift} label="Confirmed gifts" value={Number(total?.count ?? 0)} />
      <StatCard icon={Users} label="Donors" value={report.donorCount} />
      <StatCard tone="accent" icon={Clock} label="Pending (all dates)" value={report.pendingCount} />
      {sponsors && <StatCard tone="success" icon={UserCheck} label="Active sponsors" value={sponsors.active} />}
      {sponsorships && <StatCard tone="sky" icon={HeartHandshake} label="Monthly commitments" value={formatTotals(sponsorships.monthlyByCurrency, "—")} />}
    </StatGrid>
  );
}
