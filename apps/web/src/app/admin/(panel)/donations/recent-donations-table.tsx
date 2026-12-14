import { HandCoins } from "lucide-react";
import Link from "next/link";
import type { DonationStatus } from "@cmp/shared/enums";
import { EmptyRow } from "@/components/admin/empty-list";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatusBadge } from "@/components/admin/status-badge";
import type { DonationRow } from "@/lib/api-types";
import { methodLabels, purposeLabels, shortDate } from "../giving-labels";
import { formatGiftUsd } from "./format";

const headers = [
  "Date",
  "Reference",
  "Donor",
  "Amount (USD)",
  "Channel",
  "Purpose",
  "Status",
];
const statusLabels: Record<DonationStatus, string> = {
  pending: "Pending",
  succeeded: "Succeeded",
  failed: "Failed",
  cancelled: "Cancelled",
  reversed: "Reversed",
};

type Props = {
  donations: DonationRow[];
  page: number;
  pageSize: number;
  filtered: boolean;
  emptyDescription?: string;
};

/** Recent/filtered gifts; horizontal scrolling preserves every column on mobile. */
export function RecentDonationsTable({
  donations,
  page,
  pageSize,
  filtered,
  emptyDescription,
}: Props) {
  return (
    <section className="min-w-0 space-y-3">
      <h2 className="text-title font-bold text-ink-900">Recent donations</h2>
      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full whitespace-nowrap text-left text-body">
          <thead className="bg-brand-50 text-caption font-bold text-ink-700 uppercase">
            <tr>
              <NumberHeader />
              {headers.map((header) => (
                <th key={header} className="px-4 py-3">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {donations.map((donation, index) => (
              <DonationTableRow
                key={donation.id}
                donation={donation}
                n={(page - 1) * pageSize + index + 1}
              />
            ))}
            {donations.length === 0 && (
              <EmptyRow
                colSpan={headers.length + 1}
                icon={HandCoins}
                title="No donations yet"
                description={
                  emptyDescription ??
                  "Gifts made on the Donate page appear here as soon as the donor starts paying."
                }
                filtered={filtered}
                clearHref="/admin/donations"
              />
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function DonationTableRow({
  donation,
  n,
}: {
  donation: DonationRow;
  n: number;
}) {
  return (
    <tr className="hover:bg-ink-50/60">
      <RowNumber n={n} />
      <td className="px-4 py-3 whitespace-nowrap text-ink-500">
        {shortDate(donation.createdAt)}
      </td>
      <td className="px-4 py-3 font-mono">
        <Link
          href={`/admin/donations/${donation.id}`}
          className="font-semibold text-brand-700 hover:underline"
        >
          {donation.reference}
        </Link>
      </td>
      <td className="px-4 py-3">
        {donation.donor.organization ?? donation.donor.name}
        {donation.anonymous && (
          <span className="ml-1 text-caption text-ink-400">(anonymous)</span>
        )}
      </td>
      <td className="px-4 py-3 font-semibold whitespace-nowrap tabular-nums">
        {formatGiftUsd(donation.amountMinor, donation.currency)}
        {donation.frequency === "monthly" && (
          <span className="ml-1 text-caption font-normal text-ink-500">
            /month
          </span>
        )}
      </td>
      <td className="px-4 py-3">
        {methodLabels[donation.method] ?? donation.method}
      </td>
      <td className="px-4 py-3">
        {purposeLabels[donation.purpose] ?? donation.purpose}
        {donation.campaignSlug && (
          <span className="block text-caption text-ink-500">
            {donation.campaignSlug}
          </span>
        )}
      </td>
      <td className="px-4 py-3">
        <StatusBadge tone={donation.status}>
          {statusLabels[donation.status]}
        </StatusBadge>
        {donation.isTest && (
          <span className="ml-1 text-caption text-accent-700">test</span>
        )}
      </td>
    </tr>
  );
}
