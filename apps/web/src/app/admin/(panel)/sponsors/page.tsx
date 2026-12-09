import type { Metadata } from "next";
import { HeartHandshake, MailWarning, UserCheck, Users } from "lucide-react";
import { requirePermission } from "@/auth/guard";
import { listSponsors } from "@/cms/sponsors-store";
import { ListControls } from "@/components/admin/list-controls";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { SponsorsTable } from "./sponsors-table";

export const metadata: Metadata = { title: "Sponsor accounts" };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** Who uses the sponsor portal: verified or not, last sign-in, children supported and what they gave. */
export default async function SponsorsPage({ searchParams }: Props) {
  await requirePermission("sponsorship:read");
  const [sponsors, params] = await Promise.all([listSponsors(), searchParams]);
  const view = await readListView(params);
  const shown = applyListView(sponsors, view, (s) => s.createdAt);
  const recent = applyListView(sponsors.filter((s) => s.lastLoginAt), { period: "month", sort: "newest" }, (s) => s.lastLoginAt ?? s.createdAt);
  return (
    <>
      <PageHeader title="Sponsor accounts" description="People who created an account on the sponsor portal. Gifts are matched to an account by email." />
      <StatGrid>
        <StatCard icon={Users} label="Accounts" value={sponsors.length} />
        <StatCard icon={HeartHandshake} label="Supporting a child" value={sponsors.filter((s) => s.children > 0).length} tone="accent" />
        <StatCard icon={UserCheck} label="Signed in this month" value={recent.length} tone="sky" />
        <StatCard icon={MailWarning} label="Email not confirmed" value={sponsors.filter((s) => !s.verified).length} tone="ink" hint="They can't sign in yet" />
      </StatGrid>
      <ListControls params={params} shown={shown.length} total={sponsors.length} dateLabel="joined" />
      <SponsorsTable sponsors={shown} filtered={view.period !== "all"} />
    </>
  );
}
