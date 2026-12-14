import { CircleCheck, Clock, FlaskConical, HandCoins, Users } from "lucide-react";
import Link from "next/link";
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
export function DonationStats({ summary, testsIncluded = false }: { summary: DonationSummary; testsIncluded?: boolean }) {
  return (
    <>
      <TestGiftsNote count={testsIncluded ? 0 : summary.testSuccessful} />
      <StatGrid summary={summary} />
    </>
  );
}

/** Test gifts show a success page but are never counted, so say where they went. */
export function TestGiftsNote({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <p className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-accent-500/10 px-4 py-3 text-body text-accent-700">
      <FlaskConical className="size-4 shrink-0" aria-hidden />
      {count} successful test {count === 1 ? "gift is" : "gifts are"} not counted in these totals.
      <Link href="/admin/donations?tests=1" className="font-semibold underline">
        View test gifts
      </Link>
    </p>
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
