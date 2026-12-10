import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Gift, Inbox, PackageCheck } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { pageFromParams } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import { EmptyRow } from "@/components/admin/empty-list";
import type { GiftRow } from "@/lib/api-types";
import { giftStatuses } from "@cmp/shared/enums";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { listGifts } from "@/cms/giving-store";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { shortDate } from "../giving-labels";

export const metadata: Metadata = { title: "In-kind gifts" };

export default async function GiftsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requirePermission("donations:read");
  const params = await searchParams;
  const current = giftStatuses.find((s) => s === params.status);
  const view = await readListView(params);
  const inPeriod = applyListView(await listGifts(), view, (g) => g.createdAt);
  const gifts = current ? inPeriod.filter((g) => g.status === current) : inPeriod;
  const { shown, page, pageSize, offset } = pageFromParams(gifts, params);

  return (
    <>
      <PageHeader title="In-kind gifts" description="Offers from the Donate page. Approve, receive, then record each distribution. Estimated values are never counted as cash." />
      <GiftStats gifts={inPeriod} />
      <ListControls params={params} statuses={giftStatuses.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} shown={gifts.length} total={inPeriod.length} dateLabel="offered" />
      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full whitespace-nowrap text-left text-body">
          <thead className="bg-brand-50 text-caption font-bold text-ink-700 uppercase">
            <tr><NumberHeader />{["Date", "Reference", "Donor", "Items", "Received", "Est. value", "Status"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {shown.map((g, i) => (
              <tr key={g.id}>
                <RowNumber n={offset + i + 1} />
                <td className="px-4 py-3 whitespace-nowrap text-ink-500">{shortDate(g.createdAt)}</td>
                <td className="px-4 py-3 font-mono"><Link href={`/admin/gifts/${g.id}`} className="font-semibold text-brand-700 hover:underline">{g.reference}</Link></td>
                <td className="px-4 py-3">{g.donor.organization ?? g.donor.name}</td>
                <td className="px-4 py-3"><span className="capitalize">{g.category}</span>: {g.quantity} {g.unit}</td>
                <td className="px-4 py-3 tabular-nums">{g.receivedQuantity}</td>
                <td className="px-4 py-3 tabular-nums">{g.estimatedValueMinor === null ? "—" : formatMoney(g.estimatedValueMinor, g.currency)}</td>
                <td className="px-4 py-3"><StatusBadge tone={g.status}>{g.status}</StatusBadge></td>
              </tr>
            ))}
            {gifts.length === 0 && <EmptyRow colSpan={8} icon={Gift} title="No gift offers yet" description="Offers of goods made on the Donate page will appear here for review." filtered={Boolean(current || params.period)} clearHref="/admin/gifts" />}
          </tbody>
        </table>
      </div>
      <UrlPagination params={params} page={page} pageSize={pageSize} total={gifts.length} />
    </>
  );
}

function GiftStats({ gifts }: { gifts: GiftRow[] }) {
  const count = (status: string) => gifts.filter((g) => g.status === status).length;
  return (
    <StatGrid>
      <StatCard icon={Gift} label="Gift offers" value={gifts.length} />
      <StatCard icon={Inbox} label="Waiting for review" value={count("offered")} tone="accent" />
      <StatCard icon={CheckCircle2} label="Approved" value={count("approved")} tone="sky" />
      <StatCard icon={PackageCheck} label="Received" value={count("received") + count("closed")} />
    </StatGrid>
  );
}
