import type { Metadata } from "next";
import { GraduationCap, HandCoins, UserCheck, UserRoundSearch } from "lucide-react";
import { can } from "@cmp/shared/permissions";
import { requirePermission } from "@/auth/guard";
import { listStudents } from "@/cms/sponsorship-store";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { SlashTrail } from "@/components/admin/slash-trail";
import { ChildrenTable } from "./children-table";
import { StudentsHeaderActions } from "./students-header-actions";

export const metadata: Metadata = { title: "Children" };

const percent = (part: number, total: number) => (total ? `${Math.round((part / total) * 100)}%` : undefined);

export default async function StudentsPage() {
  const user = await requirePermission("sponsorship:read");
  const { students, stats } = await listStudents();
  const canWrite = can(user.role, "sponsorship:write");
  const counts = { all: stats.total, funded: stats.funded, needs_sponsor: stats.needsSponsor, partial: stats.partial };

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <SlashTrail steps={[{ label: "Sponsorship" }, { label: "Children" }]} />
          <h1 className="text-heading font-extrabold text-ink-900">Children</h1>
          <p className="text-body text-ink-600">Manage child profiles, sponsorships, and public visibility on the website.</p>
        </div>
        <div className="flex flex-wrap gap-2"><StudentsHeaderActions canWrite={canWrite} /></div>
      </div>
      <StatGrid>
        <StatCard icon={GraduationCap} label="Total children" value={stats.total} />
        <StatCard icon={UserCheck} label="Sponsored" value={stats.funded} hint={percent(stats.funded, stats.total)} tone="success" />
        <StatCard icon={UserRoundSearch} label="Available" value={stats.needsSponsor} hint={percent(stats.needsSponsor, stats.total)} tone="sky" />
        <StatCard icon={HandCoins} label="Pending" value={stats.partial} hint={percent(stats.partial, stats.total)} tone="accent" />
      </StatGrid>
      <ChildrenTable students={students} canWrite={canWrite} counts={counts} />
    </>
  );
}
