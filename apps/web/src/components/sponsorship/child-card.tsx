import { UserRound } from "lucide-react";
import Image from "next/image";
import { formatMoney } from "@cmp/shared/donations/config";
import { fill } from "@/lib/fill";
import type { StudentCard } from "@/content/students";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

type Props = { student: StudentCard; t: Dictionary["child"]; intlLocale: string };

const tones = { needs_sponsor: "bg-accent-700 text-white", partial: "bg-sky-100 text-ink-900", funded: "bg-success text-white" };

/** Photo, first name, age, class, area and the monthly amount; the whole card opens the child's page. */
export function ChildCard({ student, t, intlLocale }: Props) {
  const money = (amount: number) => formatMoney(amount, "USD", intlLocale);
  const facts = [student.age ? fill(t.age, { age: String(student.age) }) : "", student.className, student.location];
  return (
    <LocalizedLink href={`/sponsor/child/${student.code}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <div className="relative aspect-[4/3] overflow-hidden bg-brand-50">
        {student.photoUrl ? (
          <Image src={student.photoUrl} alt={student.firstName} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <UserRound aria-hidden className="absolute inset-0 m-auto size-20 text-brand-400" />
        )}
        <span className={cn("absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-bold", tones[student.funding.status])}>{t.statuses[student.funding.status]}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-bold">{student.firstName}</h3>
        <p className="text-sm text-ink-500">{facts.filter(Boolean).join(" · ")}</p>
        <p className="mt-4 text-lg font-semibold text-ink-900 tabular-nums">{money(student.goalMinor)}</p>
        <p className="text-xs text-ink-500">{t.monthlyAmount}</p>
        <div className="mt-auto pt-4">
          <span className="inline-flex w-full items-center justify-center rounded-lg bg-accent-500 px-4 py-2 text-sm font-bold text-ink-950 transition group-hover:bg-accent-400">{t.sponsorCta}</span>
        </div>
      </div>
    </LocalizedLink>
  );
}
