import type { Metadata } from "next";
import { CircleCheck, Clock, Download, HandCoins, XCircle } from "lucide-react";
import Link from "next/link";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { ChildPhoto } from "@/components/sponsorship/child-photo";
import { AutoRefresh } from "@/components/ui/auto-refresh";
import { donationFilterKeys, filterQuery, getDonationSummary, listDonations } from "@/cms/giving-store";
import { EmptyRow } from "@/components/admin/empty-list";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { dateRange, readListView } from "@/lib/list-view";
import { readPage } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import type { DonationRow, DonationSummary } from "@/lib/api-types";
import { ReviewButtons } from "./review-buttons";
import { paymentState } from "./status";
import { PageHeader } from "@/components/admin/page-header";
import { buttonStyles } from "@/components/ui/button";
import { StatusBadge } from "@/components/admin/status-badge";
import { methodLabels, purposeLabels, shortDate } from "../giving-labels";
import { DonationFilters } from "./filters";
import { receivedUsd } from "./donation-stats";
import { formatGiftUsd } from "./format";

export const metadata: Metadata = { title: "Transactions" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** True when anything narrows the list (search, status, channel, period or test payments). */
const isFiltered = (params: Record<string, string | undefined>) => ["q", "status", "method", "campaign", "period", "tests", "scope"].some((key) => params[key]);

export default async function DonationsPage({ searchParams }: Props) {
  const user = await requirePermission("donations:read");
  const params = await searchParams;
  const view = await readListView(params);
  const query = filterQuery({ ...params, ...dateRange(view) }, donationFilterKeys);
  const { page, pageSize } = readPage(params);
  const pageQuery = filterQuery({ ...params, ...dateRange(view), page: String(page), pageSize: String(pageSize), sort: params.sort?.startsWith("amount") ? params.sort : view.sort }, [...donationFilterKeys, "page", "pageSize", "sort"]);
  const [donations, summary] = await Promise.all([listDonations(pageQuery), getDonationSummary(query)]);
  const canReview = can(user.role, "donations:write");

  return (
    <>
      <PageHeader
        title="Transactions"
        actions={
          <a href={`/admin/donations/export${query}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
            <Download className="size-4" aria-hidden /> Export CSV (Excel)
          </a>
        }
      />
      <DonationStats summary={summary} />
      {params.campaign && <CampaignFilterNote slug={params.campaign} params={params} />}
      <DonationFilters params={params} />
      <AutoRefresh />
      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full whitespace-nowrap text-left text-body">
          <thead className="bg-brand-50 text-caption font-bold text-ink-700 uppercase">
            <tr>
              <NumberHeader />
              {["Date", "Reference", "Sponsor", "Child", "Amount (USD)", "Method", "Proof", "Status", "Actions"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {donations.map((d, i) => <TransactionRow key={d.id} d={d} n={(page - 1) * pageSize + i + 1} canReview={canReview} />)}
            {donations.length === 0 && <EmptyRow colSpan={10} icon={HandCoins} title="No transactions yet" description="Payments made on the website appear here as soon as the sponsor starts paying." filtered={isFiltered(params)} clearHref="/admin/donations" />}
          </tbody>
        </table>
      </div>
      <UrlPagination params={params} page={page} pageSize={pageSize} total={summary.count} />
    </>
  );
}

function TransactionRow({ d, n, canReview }: { d: DonationRow; n: number; canReview: boolean }) {
  const state = paymentState(d);
  const sponsor = d.donor.organization ?? d.donor.name;
  const amount = formatGiftUsd(d.amountMinor, d.currency);
  return (
    <tr className="hover:bg-ink-50/60">
      <RowNumber n={n} />
      <td className="px-4 py-3 text-ink-500">{shortDate(d.createdAt)}</td>
      <td className="px-4 py-3 font-mono"><Link href={`/admin/donations/${d.id}`} className="font-semibold text-brand-700 hover:underline">{d.reference}</Link></td>
      <td className="px-4 py-3">{sponsor}{d.anonymous && <span className="ml-1 text-caption text-ink-400">(anonymous)</span>}<span className="block text-caption text-ink-500">{d.donor.email}</span></td>
      <td className="px-4 py-3">
        {d.student ? (
          <Link href={`/admin/students/${d.student.id}`} className="inline-flex items-center gap-2 hover:underline">
            <span className="relative size-8 shrink-0 overflow-hidden rounded-full bg-brand-50"><ChildPhoto src={d.student.photoUrl} alt="" sizes="32px" /></span>
            {d.student.fullName}
          </Link>
        ) : <span className="text-ink-500">{purposeLabels[d.purpose] ?? d.purpose}</span>}
      </td>
      <td className="px-4 py-3 font-semibold tabular-nums">{amount}{d.frequency === "monthly" && <span className="ml-1 text-caption font-normal text-ink-500">/month</span>}</td>
      <td className="px-4 py-3">{methodLabels[d.method] ?? d.method}</td>
      <td className="px-4 py-3 font-mono text-caption text-ink-500" title={d.providerReference ?? undefined}>{d.providerReference ? `${d.providerReference.slice(0, 14)}${d.providerReference.length > 14 ? "…" : ""}` : "—"}</td>
      <td className="px-4 py-3"><StatusBadge tone={state.tone}>{state.label}</StatusBadge></td>
      <td className="px-4 py-3">{canReview && d.status === "pending" ? <ReviewButtons id={d.id} reference={d.reference} amount={amount} sponsor={sponsor} /> : <Link href={`/admin/donations/${d.id}`} className="font-semibold text-brand-700 hover:underline">View</Link>}</td>
    </tr>
  );
}

/** Shown when the list is narrowed to one campaign (from its status page). */
function CampaignFilterNote({ slug, params }: { slug: string; params: Record<string, string | undefined> }) {
  const withoutCampaign = filterQuery({ ...params, campaign: undefined }, donationFilterKeys);
  return (
    <p className="mb-3 flex flex-wrap items-center gap-2 text-body text-ink-700">
      Only gifts to the campaign <span className="rounded-md bg-ink-100 px-2 py-0.5 font-mono text-caption">{slug}</span>
      <Link href={`/admin/donations${withoutCampaign}`} className="font-semibold text-brand-700 hover:underline">Show all campaigns</Link>
    </p>
  );
}

/** Totals over every donation matching the filters (computed by the API, not from the page shown). */
function DonationStats({ summary }: { summary: DonationSummary }) {
  const confirmed = summary.received.reduce((sum, row) => sum + row.count, 0);
  const received = receivedUsd(summary);
  return (
    <StatGrid>
      <StatCard icon={HandCoins} label="Received (USD)" value={formatGiftUsd(received, "USD")} hint={`${confirmed} confirmed ${confirmed === 1 ? "gift" : "gifts"}`} />
      <StatCard icon={CircleCheck} label="Donations" value={summary.count} hint="Matching these filters" tone="sky" />
      <StatCard icon={Clock} label="Waiting for payment" value={summary.pending} tone="accent" />
      <StatCard icon={XCircle} label="Failed or cancelled" value={summary.failed} tone={summary.failed ? "danger" : "ink"} />
    </StatGrid>
  );
}
