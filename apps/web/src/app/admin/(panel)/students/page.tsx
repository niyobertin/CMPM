import type { Metadata } from "next";
import { FileSpreadsheet, GraduationCap, HandCoins, Plus, UserCheck, UserRoundSearch } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { can } from "@cmp/shared/permissions";
import { formatMoney } from "@cmp/shared/donations/config";
import { requirePermission } from "@/auth/guard";
import { listStudents } from "@/cms/sponsorship-store";
import { PageHeader } from "@/components/admin/page-header";
import { buttonStyles } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { StatCard } from "../dashboard/stat-card";

export const metadata: Metadata = { title: "Children" };

const statusTone = { needs_sponsor: "bg-accent-500/10 text-accent-700", partial: "bg-sky-100 text-ink-800", funded: "bg-success/10 text-success" };
const statusText = { needs_sponsor: "Needs sponsor", partial: "Partly funded", funded: "Fully funded" };

export default async function StudentsPage() {
  const user = await requirePermission("sponsorship:read");
  const { students, stats, generalFund } = await listStudents();
  const fund = generalFund.map((f) => formatMoney(f.total, f.currency)).join(" + ") || formatMoney(0, "RWF");

  return (
    <>
      <PageHeader
        title="Children"
        description={`Sponsorship profiles. Received ${formatMoney(stats.receivedRwf, "RWF")} of ${formatMoney(stats.goalRwf, "RWF")}. General sponsorship fund: ${fund}.`}
        actions={can(user.role, "sponsorship:write") && (
          <>
            <Link href="/admin/students/import" className={buttonStyles({ variant: "outline", size: "sm" })}><FileSpreadsheet className="size-4" aria-hidden /> Import from Excel</Link>
            <Link href="/admin/students/new" className={buttonStyles({ size: "sm" })}><Plus className="size-4" aria-hidden /> Add child</Link>
          </>
        )}
      />
      <div className="mb-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={GraduationCap} label="Registered children" value={stats.total} />
        <StatCard icon={UserRoundSearch} label="Need a sponsor" value={stats.needsSponsor} />
        <StatCard icon={HandCoins} label="Partly sponsored" value={stats.partial} />
        <StatCard icon={UserCheck} label="Fully sponsored" value={stats.funded} />
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {students.map((s) => {
          const percent = s.goalMinor > 0 ? Math.min(100, Math.round((s.funding.received / s.goalMinor) * 100)) : 0;
          return (
            <li key={s.id}>
              <Link href={`/admin/students/${s.id}`} className="flex gap-4 rounded-2xl border border-ink-100 bg-white p-4 shadow-card transition hover:shadow-card-hover">
                <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-brand-50">
                  {s.photoUrl && <Image src={s.photoUrl} alt="" fill sizes="80px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{s.fullName}</p>
                  <p className="truncate text-xs text-ink-500">{[s.school, s.className].filter(Boolean).join(" · ") || "—"}</p>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-100"><div className="h-full bg-brand-600" style={{ width: `${percent}%` }} /></div>
                  <p className="mt-1 flex items-center justify-between text-xs">
                    <span className={cn("rounded-full px-2 py-0.5 font-semibold", statusTone[s.funding.status])}>{statusText[s.funding.status]}</span>
                    <span className="tabular-nums text-ink-500">{formatMoney(s.funding.received, "RWF")} / {formatMoney(s.goalMinor, "RWF")}</span>
                  </p>
                  {!s.published && <p className="mt-1 text-xs text-ink-400">Not public</p>}
                </div>
              </Link>
            </li>
          );
        })}
        {students.length === 0 && <li className="col-span-full rounded-2xl border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">No children yet. Import them from Excel or add one.</li>}
      </ul>
    </>
  );
}
