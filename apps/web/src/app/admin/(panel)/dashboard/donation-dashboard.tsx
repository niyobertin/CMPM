import { Download } from "lucide-react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { PageHeader } from "@/components/admin/page-header";
import { PeriodFilter } from "@/components/admin/period-filter";
import { buttonStyles } from "@/components/ui/button";
import { UrlPagination } from "@/components/ui/url-pagination";
import {
  donationFilterKeys,
  filterQuery,
  getDonationSummary,
  getReport,
  listDonations,
} from "@/cms/giving-store";
import type { DonationRow, DonationSummary, Report, ReportRow } from "@/lib/api-types";
import { dateRange, readListView } from "@/lib/list-view";
import { readPage } from "@/lib/pagination";
import { DonationChart } from "../donations/donation-chart";
import { DonationStats } from "../donations/donation-stats";
import { PaymentsToReview } from "../donations/payments-to-review";
import { RecentDonationsTable } from "../donations/recent-donations-table";
import type { DonationDashboardParams } from "./donation-params";
import { DonationError } from "./donation-error";
import { SponsorOverview } from "./sponsor-overview";

type Params = DonationDashboardParams;
type Props = { params: Params };

const isFiltered = (params: Params) =>
  ["q", "status", "method", "campaign", "period", "tests"].some(
    (key) => params[key],
  );

/** Donation overview for admin/finance on the signed-in landing page. */
export async function DonationDashboard({ params }: Props) {
  const view = await readListView(params);
  const range = dateRange(view);
  const rangeParams = { ...params, from: range.from, to: range.to };
  const query = filterQuery(rangeParams, donationFilterKeys);
  const { page, pageSize: chosenSize } = readPage(params);
  // Finance asked for at least five recent gifts on the landing page.
  const pageSize = Math.max(5, chosenSize);
  const pageQuery = filterQuery(
    {
      ...rangeParams,
      page: String(page),
      pageSize: String(pageSize),
      sort: view.sort,
    },
    [...donationFilterKeys, "page", "pageSize", "sort"],
  );
  const reportQuery = filterQuery(rangeParams, ["from", "to"]);
  const reviewParams = {
    ...rangeParams,
    pageSize: "5",
    sort: "newest",
    status: "",
  };
  const reviewKeys = [...donationFilterKeys, "pageSize", "sort"];
  const pendingQuery = filterQuery(
    { ...reviewParams, status: "pending" },
    reviewKeys,
  );
  const failedQuery = filterQuery(
    { ...reviewParams, status: "failed" },
    reviewKeys,
  );

  let donations: DonationRow[];
  let summary: DonationSummary;
  let report: Report;
  let pendingPayments: DonationRow[];
  let failedPayments: DonationRow[];
  try {
    [donations, summary, report, pendingPayments, failedPayments] =
      await Promise.all([
        listDonations(pageQuery),
        getDonationSummary(query),
        getReport(reportQuery),
        listDonations(pendingQuery),
        listDonations(failedQuery),
      ]);
  } catch (error) {
    unstable_rethrow(error);
    return <DonationError params={params} />;
  }
  const chartRows: ReportRow[] = report.byMonth;

  const paymentsToReview = [...pendingPayments, ...failedPayments]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        actions={
          <>
            <PeriodFilter params={params} />
            <a
              href={`/admin/donations/export${query}`}
              download
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              <Download className="size-4" aria-hidden /> Export CSV (Excel)
            </a>
          </>
        }
      />
      <DonationStats summary={summary} />
      {report.sponsors && <SponsorOverview metrics={report.sponsors} />}
      {params.campaign && (
        <CampaignFilterNote slug={params.campaign} params={params} />
      )}
      <div className="grid min-w-0 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <DonationChart rows={chartRows} />
        <PaymentsToReview donations={paymentsToReview} />
      </div>
      <RecentDonationsTable
        donations={donations}
        page={page}
        pageSize={pageSize}
        filtered={isFiltered(params)}
      />
      <UrlPagination
        params={params}
        page={page}
        pageSize={pageSize}
        total={summary.count}
      />
    </div>
  );
}

function CampaignFilterNote({
  slug,
  params,
}: {
  slug: string;
  params: Params;
}) {
  const withoutCampaign = filterQuery(
    { ...params, campaign: undefined },
    donationFilterKeys,
  );
  return (
    <p className="flex flex-wrap items-center gap-2 text-body text-ink-700">
      Only gifts to <span className="font-mono text-caption">{slug}</span>
      <Link
        href={`/admin${withoutCampaign}`}
        className="font-semibold text-brand-700 hover:underline"
      >
        Show all campaigns
      </Link>
    </p>
  );
}
