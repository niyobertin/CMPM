import type { Metadata } from "next";
import { CircleCheck, Clock, Download, HandCoins, XCircle } from "lucide-react";
import Link from "next/link";
import { requirePermission } from "@/auth/guard";
import { donationFilterKeys, filterQuery, getDonationSummary, listDonations } from "@/cms/giving-store";
import { EmptyRow } from "@/components/admin/empty-list";
import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { dateRange, readListView } from "@/lib/list-view";
import { readPage } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import type { DonationSummary } from "@/lib/api-types";
import { PageHeader } from "@/components/admin/page-header";
import { buttonStyles } from "@/components/ui/button";
import { StatusBadge } from "@/components/admin/status-badge";
import { methodLabels, purposeLabels, shortDate } from "../giving-labels";
import { DonationFilters } from "./filters";
import { receivedUsd, TestGiftsNote } from "./donation-stats";
import { formatGiftUsd } from "./format";

export const metadata: Metadata = { title: "Donations" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** True when anything narrows the list (search, status, channel, period or test payments). */
const isFiltered = (params: Record<string, string | undefined>) => ["q", "status", "method", "campaign", "period", "tests"].some((key) => params[key]);

export default async function DonationsPage({ searchParams }: Props) {
  await requirePermission("donations:read");
  const params = await searchParams;
  const view = await readListView(params);
  const query = filterQuery({ ...params, ...dateRange(view) }, donationFilterKeys);
  const { page, pageSize } = readPage(params);
  const pageQuery = filterQuery({ ...params, ...dateRange(view), page: String(page), pageSize: String(pageSize), sort: view.sort }, [...donationFilterKeys, "page", "pageSize", "sort"]);
  const [donations, summary] = await Promise.all([listDonations(pageQuery), getDonationSummary(query)]);

  return (
    <>
      <PageHeader
        title="Donations"
        actions={
          <a href={`/admin/donations/export${query}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
            <Download className="size-4" aria-hidden /> Export CSV (Excel)
          </a>
        }
      />
      <TestGiftsNote count={params.tests === "1" ? 0 : summary.testSuccessful} />
      <DonationStats summary={summary} />
      {params.campaign && <CampaignFilterNote slug={params.campaign} params={params} />}
      <DonationFilters params={params} />
      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white shadow-card">
        <table className="w-full whitespace-nowrap text-left text-body">
          <thead className="bg-brand-50 text-caption font-bold text-ink-700 uppercase">
            <tr>
              <NumberHeader />
              {["Date", "Reference", "Donor", "Amount (USD)", "Channel", "Purpose", "Status"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {donations.map((d, i) => (
              <tr key={d.id} className="hover:bg-ink-50/60">
                <RowNumber n={(page - 1) * pageSize + i + 1} />
                <td className="px-4 py-3 whitespace-nowrap text-ink-500">{shortDate(d.createdAt)}</td>
                <td className="px-4 py-3 font-mono"><Link href={`/admin/donations/${d.id}`} className="font-semibold text-brand-700 hover:underline">{d.reference}</Link></td>
                <td className="px-4 py-3">{d.donor.organization ?? d.donor.name}{d.anonymous && <span className="ml-1 text-caption text-ink-400">(anonymous)</span>}</td>
                <td className="px-4 py-3 font-semibold whitespace-nowrap tabular-nums">{formatGiftUsd(d.amountMinor, d.currency)}{d.frequency === "monthly" && <span className="ml-1 text-caption font-normal text-ink-500">/month</span>}</td>
                <td className="px-4 py-3">{methodLabels[d.method] ?? d.method}</td>
                <td className="px-4 py-3">{purposeLabels[d.purpose] ?? d.purpose}{d.campaignSlug && <span className="block text-caption text-ink-500">{d.campaignSlug}</span>}</td>
                <td className="px-4 py-3"><StatusBadge tone={d.status}>{d.status}</StatusBadge>{d.isTest && <span className="ml-1 text-caption text-accent-700">test</span>}</td>
              </tr>
            ))}
            {donations.length === 0 && <EmptyRow colSpan={9} icon={HandCoins} title="No donations yet" description="Gifts made on the Donate page appear here as soon as the donor starts paying." filtered={isFiltered(params)} clearHref="/admin/donations" />}
          </tbody>
        </table>
      </div>
      <UrlPagination params={params} page={page} pageSize={pageSize} total={summary.count} />
    </>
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
