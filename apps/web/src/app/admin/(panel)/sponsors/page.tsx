import type { Metadata } from "next";
import Link from "next/link";
import { Download, HeartHandshake, UserCheck, UserRound, Users } from "lucide-react";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { filterQuery } from "@/cms/giving-store";
import { listSponsors, sponsorFilterKeys } from "@/cms/sponsors-store";
import { PageHeader } from "@/components/admin/page-header";
import { QueryFilters } from "@/components/admin/query-filters";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { UrlPagination } from "@/components/ui/url-pagination";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { AddSponsorButton } from "./sponsor-form";
import { SponsorsTable } from "./sponsors-table";

export const metadata: Metadata = { title: "Sponsors" };

type Params = Record<string, string | undefined>;
type Props = { searchParams: Promise<Params> };

const filtered = (params: Params) => ["q", "type", "status"].some((key) => params[key]);

export default async function SponsorsPage({ searchParams }: Props) {
  const user = await requirePermission("sponsorship:read");
  const params = await searchParams;
  const query = filterQuery(
    { ...params, page: params.page ?? "1", pageSize: params.pageSize ?? "20" },
    sponsorFilterKeys,
  );
  const list = await listSponsors(query);
  const canWrite = can(user.role, "sponsorship:write");

  return (
    <>
      <PageHeader
        title="Sponsors"
        description="Manage registered and guest sponsors."
        actions={
          <>
            <a href={`/admin/sponsors/export${filterQuery(params, sponsorFilterKeys.filter((key) => key !== "page" && key !== "pageSize"))}`} download className={buttonStyles({ variant: "outline", size: "sm" })}>
              <Download className="size-4" aria-hidden /> Export
            </a>
            {canWrite && <AddSponsorButton />}
          </>
        }
      />
      <StatGrid>
        <StatCard icon={Users} label="Total sponsors" value={list.stats.total} />
        <StatCard icon={UserCheck} label="Registered" value={list.stats.registered} tone="sky" />
        <StatCard icon={UserRound} label="Guests" value={list.stats.guest} tone="accent" />
        <StatCard icon={HeartHandshake} label="Active" value={list.stats.active} />
      </StatGrid>
      <SponsorTabs params={params} counts={list.stats} />
      <QueryFilters
        params={params}
        placeholder="Search name, email, phone, country"
        fields={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "", label: "All statuses" },
              { value: "active", label: "Active" },
              { value: "pending", label: "Pending" },
              { value: "inactive", label: "Inactive" },
              { value: "archived", label: "Archived" },
            ],
          },
          {
            key: "sort",
            label: "Sort",
            options: [
              { value: "", label: "Newest first" },
              { value: "oldest", label: "Oldest first" },
              { value: "name", label: "Name A–Z" },
              { value: "last_gift", label: "Last gift" },
              { value: "given", label: "Total paid" },
            ],
          },
        ]}
      />
      <SponsorsTable sponsors={list.sponsors} offset={(list.page - 1) * list.pageSize} canWrite={canWrite} filtered={filtered(params)} />
      <UrlPagination params={params} page={list.page} pageSize={list.pageSize} total={list.total} />
    </>
  );
}

function SponsorTabs({ params, counts }: { params: Params; counts: { total: number; registered: number; guest: number } }) {
  const current = params.type === "registered" || params.type === "guest" ? params.type : "all";
  const tabs = [
    { id: "all", label: "All", count: counts.total },
    { id: "registered", label: "Registered", count: counts.registered },
    { id: "guest", label: "Guests", count: counts.guest },
  ] as const;
  return (
    <nav aria-label="Sponsor type" className="mb-4 flex gap-1 border-b border-ink-100">
      {tabs.map((tab) => {
        const next = new URLSearchParams();
        for (const [key, value] of Object.entries({ ...params, page: undefined, type: tab.id === "all" ? undefined : tab.id })) {
          if (value) next.set(key, value);
        }
        const href = `/admin/sponsors${next.size ? `?${next}` : ""}`;
        return (
          <Link key={tab.id} href={href} aria-current={current === tab.id ? "page" : undefined}
            className={cn("-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-body font-semibold transition-colors", current === tab.id ? "border-brand-700 text-brand-700" : "border-transparent text-ink-500 hover:text-ink-900")}>
            {tab.label}
            <span className={cn("rounded-full px-2 text-caption tabular-nums", current === tab.id ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-500")}>{tab.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}
