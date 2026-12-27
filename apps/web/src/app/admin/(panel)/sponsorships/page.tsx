import type { Metadata } from "next";
import { AlertTriangle, CheckCircle2, Clock, Download, HandCoins, HeartHandshake, Wallet } from "lucide-react";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { filterQuery } from "@/cms/giving-store";
import { listSponsorships, sponsorOptions } from "@/cms/sponsors-store";
import { listStudents } from "@/cms/sponsorship-store";
import { PageHeader } from "@/components/admin/page-header";
import { QueryFilters } from "@/components/admin/query-filters";
import { StatCard } from "@/components/admin/stat-card";
import { UrlPagination } from "@/components/ui/url-pagination";
import { buttonStyles } from "@/components/ui/button";
import { formatTotals } from "../sponsors/format";
import { RemindPastDueButton } from "./reminder-button";
import { AddSponsorshipButton, type ChildChoice } from "./sponsorship-form";
import { SponsorshipsTable } from "./sponsorships-table";

export const metadata: Metadata = { title: "Sponsorships" };

type Params = Record<string, string | undefined>;
type Props = { searchParams: Promise<Params> };

const filterKeys = ["q", "status", "paymentStatus", "frequency", "currency"];
const filtered = (params: Params) => filterKeys.some((key) => params[key]);

export default async function SponsorshipsPage({ searchParams }: Props) {
  const user = await requirePermission("sponsorship:read");
  const params = await searchParams;
  const canWrite = can(user.role, "sponsorship:write");
  const query = filterQuery(
    { ...params, page: params.page ?? "1", pageSize: params.pageSize ?? "20" },
    ["q", "status", "paymentStatus", "frequency", "currency", "sort", "page", "pageSize"],
  );
  const [list, sponsorChoices, students] = await Promise.all([
    listSponsorships(query),
    canWrite ? sponsorOptions() : Promise.resolve([]),
    canWrite ? listStudents() : Promise.resolve(null),
  ]);
  const children: ChildChoice[] = (students?.students ?? []).map(({ id, fullName, code }) => ({ id, fullName, code }));
  const { stats } = list;

  return (
    <>
      <PageHeader
        title="Sponsorships"
        description="Manage sponsorship agreements between sponsors and children."
        actions={
          <>
            <a href={`/admin/sponsorships/export${filterQuery(params, filterKeys)}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden /> Export
            </a>
            {canWrite && stats.pastDue > 0 && <RemindPastDueButton count={stats.pastDue} />}
            {canWrite && <AddSponsorshipButton sponsors={sponsorChoices} childOptions={children} />}
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <StatCard icon={HeartHandshake} label="Sponsorships" value={stats.total} />
        <StatCard icon={CheckCircle2} label="Active" value={stats.active} tone="sky" />
        <StatCard icon={AlertTriangle} label="Overdue" value={stats.overdue} tone={stats.overdue ? "accent" : "ink"} />
        <StatCard icon={AlertTriangle} label="Past due" value={stats.pastDue} tone={stats.pastDue ? "danger" : "ink"} />
        <StatCard icon={Wallet} label="Monthly commitments" value={formatTotals(stats.monthlyByCurrency, "—")} tone="accent" />
        <StatCard icon={HandCoins} label="Paid to date" value={formatTotals(stats.paidByCurrency, "—")} tone="ink" />
      </div>
      <QueryFilters
        params={params}
        placeholder="Search reference, child, sponsor"
        fields={[
          {
            key: "status",
            label: "Status",
            width: "w-36",
            options: [
              { value: "", label: "All statuses" },
              { value: "pending", label: "Pending" },
              { value: "active", label: "Active" },
              { value: "paused", label: "Paused" },
              { value: "completed", label: "Completed" },
              { value: "cancelled", label: "Cancelled" },
              { value: "archived", label: "Archived" },
            ],
          },
          {
            key: "paymentStatus",
            label: "Payment status",
            width: "w-40",
            options: [
              { value: "", label: "All payment states" },
              { value: "paid", label: "Paid" },
              { value: "due", label: "Due" },
              { value: "overdue", label: "Overdue" },
              { value: "past_due", label: "Past due" },
              { value: "pending", label: "Pending" },
              { value: "failed", label: "Failed" },
              { value: "none", label: "No payment yet" },
            ],
          },
          {
            key: "frequency",
            label: "Frequency",
            width: "w-32",
            options: [
              { value: "", label: "All frequencies" },
              { value: "monthly", label: "Monthly" },
              { value: "once", label: "One-time" },
            ],
          },
          {
            key: "currency",
            label: "Currency",
            width: "w-28",
            options: [
              { value: "", label: "All currencies" },
              { value: "USD", label: "USD" },
              { value: "RWF", label: "RWF" },
            ],
          },
          {
            key: "sort",
            label: "Sort",
            width: "w-36",
            options: [
              { value: "", label: "Newest first" },
              { value: "oldest", label: "Oldest first" },
              { value: "next_payment", label: "Next payment" },
              { value: "child", label: "Child A–Z" },
              { value: "sponsor", label: "Sponsor A–Z" },
            ],
          },
        ]}
      />
      {stats.pending > 0 && (
        <p className="mb-3 flex items-center gap-2 text-caption text-ink-600">
          <Clock className="size-4 text-accent-600" aria-hidden /> Pending agreements are not counted as revenue or commitments until their first payment is confirmed.
        </p>
      )}
      <SponsorshipsTable sponsorships={list.sponsorships} offset={(list.page - 1) * list.pageSize} canWrite={canWrite} filtered={filtered(params)} />
      <UrlPagination params={params} page={list.page} pageSize={list.pageSize} total={list.total} />
    </>
  );
}
