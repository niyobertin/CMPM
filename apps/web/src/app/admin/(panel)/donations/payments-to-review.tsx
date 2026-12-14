import { HandCoins } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import type { DonationRow } from "@/lib/api-types";
import { shortDate } from "../giving-labels";
import { formatGiftUsd } from "./format";

/** Failed and pending payments that need a person to check or reconcile them. */
export function PaymentsToReview({ donations }: { donations: DonationRow[] }) {
  return (
    <Panel title="Payments to review" className="min-w-0">
      {donations.length === 0 ? (
        <EmptyState
          variant="bare"
          size="sm"
          icon={HandCoins}
          title="No payments to review"
          description="Pending and failed payments in this period appear here."
        />
      ) : (
        <ul className="divide-y divide-ink-100">
          {donations.map((donation) => (
            <ReviewItem key={donation.id} donation={donation} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function ReviewItem({ donation }: { donation: DonationRow }) {
  return (
    <li className="min-w-0 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`/admin/donations/${donation.id}`}
          className="min-w-0 font-semibold text-brand-700 hover:underline"
        >
          <span className="block truncate">
            {donation.donor.organization ?? donation.donor.name}
          </span>
          <span className="block font-mono text-caption font-normal text-ink-500">
            {donation.reference}
          </span>
        </Link>
        <StatusBadge tone={donation.status}>{donation.status}</StatusBadge>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-caption text-ink-500">
        <span>{shortDate(donation.createdAt)}</span>
        <strong className="text-body text-ink-900 tabular-nums">
          {formatGiftUsd(donation.amountMinor, donation.currency)}
        </strong>
      </div>
    </li>
  );
}
