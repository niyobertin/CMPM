import { CircleCheck, Clock, HandCoins, Users } from "lucide-react";
import { StatCard } from "@/components/admin/stat-card";
import type { DonationSummary } from "@/lib/api-types";
import { formatGiftUsd, usdMinor } from "./format";

export const donationSummaryGrid =
  "mb-6 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4";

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
    <>
      <StatGrid summary={summary} />
    </>
  );
}

function StatGrid({ summary }: { summary: DonationSummary }) {
  return (
    <div className={donationSummaryGrid}>
      <div className="min-w-0">
        <StatCard
          icon={HandCoins}
          label="Received in USD"
          value={formatGiftUsd(receivedUsd(summary), "USD")}
        />
      </div>
      <div className="min-w-0">
        <StatCard
          icon={CircleCheck}
          label="Successful donations"
          value={summary.successful}
        />
      </div>
      <div className="min-w-0">
        <StatCard icon={Users} label="Unique donors" value={summary.donors} />
      </div>
      <div className="min-w-0">
        <StatCard
          icon={Clock}
          label="Pending payments"
          value={summary.pending}
        />
      </div>
    </div>
  );
}
