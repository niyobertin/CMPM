import { CircleCheck, Clock, HandCoins, Users } from "lucide-react";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import type { DonationSummary } from "@/lib/api-types";
import { formatGiftUsd, usdMinor } from "./format";

/** Confirmed cash in USD, whatever each gift was paid in. */
export function receivedUsd(summary: DonationSummary): number {
  return summary.received.reduce(
    (total, row) => total + usdMinor(row.totalMinor, row.currency),
    0,
  );
}

/** Four totals in one currency: received in USD, then activity. */
export function DonationStats({ summary }: { summary: DonationSummary }) {
  return (
    <StatGrid>
      <StatCard icon={HandCoins} label="Received in USD" value={formatGiftUsd(receivedUsd(summary), "USD")} />
      <StatCard icon={CircleCheck} label="Successful donations" value={summary.successful} />
      <StatCard icon={Users} label="Unique donors" value={summary.donors} />
      <StatCard icon={Clock} label="Pending payments" value={summary.pending} />
    </StatGrid>
  );
}
