import { HandCoins } from "lucide-react";
import Link from "next/link";
import { EmptyRow } from "@/components/admin/empty-list";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import type { DonationRow } from "@/lib/api-types";
import { formatGiftUsd } from "../../../../donations/format";
import { methodLabels, shortDate } from "../../../../giving-labels";

/** The newest gifts made to this campaign, whatever their status, with a link to all of them. */
export function LatestGifts({ donations, allHref }: { donations: DonationRow[]; allHref: string }) {
  return (
    <Panel title="Latest gifts" actions={<Link href={allHref} className="text-body font-semibold text-brand-700 hover:underline">See all</Link>}>
      <div className="-mx-5 overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left text-body">
          <thead className="text-caption font-bold text-ink-600 uppercase">
            <tr>{["Date", "Reference", "Donor", "Amount", "Channel", "Status"].map((h) => <th key={h} className="px-5 py-2">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {donations.map((d) => (
              <tr key={d.id}>
                <td className="px-5 py-2.5 text-ink-500">{shortDate(d.createdAt)}</td>
                <td className="px-5 py-2.5 font-mono"><Link href={`/admin/donations/${d.id}`} className="font-semibold text-brand-700 hover:underline">{d.reference}</Link></td>
                <td className="px-5 py-2.5">{d.anonymous ? <span className="text-ink-500">Anonymous</span> : (d.donor.organization ?? d.donor.name)}</td>
                <td className="px-5 py-2.5 font-semibold tabular-nums">{formatGiftUsd(d.amountMinor, d.currency)}</td>
                <td className="px-5 py-2.5">{methodLabels[d.method] ?? d.method}</td>
                <td className="px-5 py-2.5"><StatusBadge tone={d.status}>{d.status}</StatusBadge></td>
              </tr>
            ))}
            {donations.length === 0 && <EmptyRow colSpan={6} icon={HandCoins} title="No gifts yet" description="Gifts appear here as soon as a donor picks this campaign on the Donate page." />}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
