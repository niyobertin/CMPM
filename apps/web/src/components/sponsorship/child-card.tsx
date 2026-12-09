import { UserRound } from "lucide-react";
import Image from "next/image";
import { formatMoney } from "@cmp/shared/donations/config";
import { fill } from "@/lib/fill";
import type { StudentCard } from "@/content/students";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

type Props = { student: StudentCard; t: Dictionary["child"]; intlLocale: string };

const tones = { needs_sponsor: "bg-accent-600 text-white", partial: "bg-sky-100 text-ink-900", funded: "bg-success text-white" };

/** Photo, first name, age, class, area and funding progress; the whole card opens the child's page. */
export function ChildCard({ student, t, intlLocale }: Props) {
  const { goalMinor: goal, funding } = student;
  const percent = goal > 0 ? Math.min(100, Math.round((funding.received / goal) * 100)) : 0;
  const money = (amount: number) => formatMoney(amount, "RWF", intlLocale);
  const facts = [student.age ? fill(t.age, { age: String(student.age) }) : "", student.className, student.location];
  return (
    <LocalizedLink href={`/sponsor/child/${student.code}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-50">
        {student.photoUrl ? (
          <Image src={student.photoUrl} alt={student.firstName} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <UserRound aria-hidden className="absolute inset-0 m-auto size-20 text-brand-200" />
        )}
        <span className={cn("absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold", tones[funding.status])}>{t.statuses[funding.status]}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold">{student.firstName}</h3>
        <p className="text-sm text-ink-500">{facts.filter(Boolean).join(" · ")}</p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink-100"><div className="h-full rounded-full bg-brand-600" style={{ width: `${percent}%` }} /></div>
        <p className="mt-2 flex justify-between gap-2 text-sm">
          <span className="font-semibold tabular-nums">{fill(t.ofGoal, { received: money(funding.received), goal: money(goal) })}</span>
          <span className="text-ink-500 tabular-nums">{percent}%</span>
        </p>
        {funding.status !== "funded" && <p className="mt-1 text-sm text-ink-700">{fill(t.stillNeeded, { amount: money(Math.max(goal - funding.received, 0)) })}</p>}
        <span className="mt-4 inline-flex items-center justify-center rounded-lg bg-accent-600 px-4 py-2 text-sm font-semibold text-white transition group-hover:bg-accent-700">{t.sponsorCta}</span>
      </div>
    </LocalizedLink>
  );
}
