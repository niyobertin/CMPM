import type { Metadata } from "next";
import { GraduationCap, HandCoins, UserCheck, UserRoundSearch } from "lucide-react";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { listStudents } from "@/cms/sponsorship-store";
import { PageHeader } from "@/components/admin/page-header";
import { ListControls } from "@/components/admin/list-controls";
import { StatCard } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { ChildrenTable } from "./children-table";
import { FundingOverview, GeneralFundCard } from "./funding-cards";
import { StudentsHeaderActions } from "./students-header-actions";

export const metadata: Metadata = { title: "Children" };

export default async function StudentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePermission("sponsorship:read");
  const [{ students: all, stats, generalFund }, params] = await Promise.all([listStudents(), searchParams]);
  const view = await readListView(params, "manual");
  const students = applyListView(all, view, (s) => s.createdAt);

  return (
    <>
      <PageHeader
        eyebrow={<span className="font-semibold">Sponsorship</span>}
        title="Children"
        description="Manage sponsorship profiles and track funding."
        actions={can(user.role, "sponsorship:write") && <StudentsHeaderActions />}
      />
      <div className="mb-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={GraduationCap} label="Registered children" value={stats.total} />
        <StatCard icon={UserRoundSearch} label="Need a sponsor" value={stats.needsSponsor} />
        <StatCard icon={HandCoins} label="Partly sponsored" value={stats.partial} />
        <StatCard icon={UserCheck} label="Fully sponsored" value={stats.funded} />
      </div>
      <div className="mb-6 grid gap-5 lg:grid-cols-[3fr_2fr]">
        <FundingOverview receivedRwf={stats.receivedRwf} goalRwf={stats.goalRwf} />
        <GeneralFundCard totals={generalFund} />
      </div>
      <ListControls params={params} shown={students.length} total={all.length} manualOrder dateLabel="added" />
      <ChildrenTable students={students} />
    </>
  );
}
