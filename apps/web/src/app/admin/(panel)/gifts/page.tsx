import type { Metadata } from "next";
import Link from "next/link";
import { giftStatuses } from "@cmp/shared/enums";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { listGifts } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { cn } from "@/lib/cn";
import { shortDate } from "../giving-labels";

export const metadata: Metadata = { title: "In-kind gifts" };

export default async function GiftsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requirePermission("donations:read");
  const { status } = await searchParams;
  const current = giftStatuses.find((s) => s === status);
  const gifts = await listGifts(current);

  return (
    <>
      <PageHeader title="In-kind gifts" description="Offers from the Donate page. Approve, receive, then record each distribution. Estimated values are never counted as cash." />
      <nav aria-label="Filter gifts" className="mb-4 flex flex-wrap gap-2">
        {[undefined, ...giftStatuses].map((s) => (
          <Link key={s ?? "all"} href={s ? `/admin/gifts?status=${s}` : "/admin/gifts"} className={cn("rounded-full px-3 py-1 text-sm font-semibold capitalize", s === current ? "bg-ink-900 text-white" : "bg-white text-ink-600 hover:bg-ink-100")}>
            {s ?? "All"}
          </Link>
        ))}
      </nav>
      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50 text-xs font-bold text-ink-700 uppercase">
            <tr>{["Date", "Reference", "Donor", "Items", "Received", "Est. value", "Status"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {gifts.map((g) => (
              <tr key={g.id}>
                <td className="px-4 py-3 whitespace-nowrap text-ink-500">{shortDate(g.createdAt)}</td>
                <td className="px-4 py-3 font-mono"><Link href={`/admin/gifts/${g.id}`} className="font-semibold text-brand-700 hover:underline">{g.reference}</Link></td>
                <td className="px-4 py-3">{g.donor.organization ?? g.donor.name}</td>
                <td className="px-4 py-3"><span className="capitalize">{g.category}</span>: {g.quantity} {g.unit}</td>
                <td className="px-4 py-3 tabular-nums">{g.receivedQuantity}</td>
                <td className="px-4 py-3 tabular-nums">{g.estimatedValueMinor === null ? "—" : formatMoney(g.estimatedValueMinor, g.currency)}</td>
                <td className="px-4 py-3"><StatusBadge tone={g.status}>{g.status}</StatusBadge></td>
              </tr>
            ))}
            {gifts.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-ink-500">No gifts yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
