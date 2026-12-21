import { BadgeCheck, UserRound } from "lucide-react";
import Image from "next/image";
import { formatMoney } from "@cmp/shared/donations/config";
import type { StudentCard } from "@/content/students";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { LocalizedLink } from "@/components/ui/localized-link";

type Props = { students: StudentCard[]; t: Dictionary; intlLocale: string };

/** Children waiting for a sponsor on the home page; every card opens that child's page. */
export function SponsorStudents({ students, t, intlLocale }: Props) {
  return (
    <div>
      <header className="mx-auto mb-10 max-w-2xl text-center">
        <h2 className="text-3xl font-semibold sm:text-4xl">{t.child.listTitle}</h2>
        <p className="mt-4 text-lg text-ink-600">{t.child.listIntro}</p>
      </header>
      <ChildrenRow students={students} t={t.child} intlLocale={intlLocale} />
      <div className="mt-10 text-center">
        <ButtonLink href="/sponsor#children" variant="outline">{t.child.seeAll}</ButtonLink>
      </div>
    </div>
  );
}

type RowProps = { students: StudentCard[]; t: Dictionary["child"]; intlLocale: string };

/** Child cards, five across on wide screens: the one layout used on the home page and the sponsor page. */
export function ChildrenRow({ students, t, intlLocale }: RowProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 md:grid-cols-3 xl:grid-cols-5">
      {students.map((student) => (
        <StudentCardLink key={student.code} student={student} t={t} intlLocale={intlLocale} />
      ))}
    </div>
  );
}

type CardProps = { student: StudentCard; t: Dictionary["child"]; intlLocale: string };

/** Photo, first name, facts and the monthly amount; the whole card opens the child's page. */
function StudentCardLink({ student, t, intlLocale }: CardProps) {
  const facts = [student.age ? fill(t.age, { age: String(student.age) }) : "", student.className, student.location].filter(Boolean);
  return (
    <LocalizedLink
      href={`/sponsor/child/${student.code}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white text-left shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-brand-50">
        {student.photoUrl ? (
          <Image src={student.photoUrl} alt={student.firstName} fill sizes="(min-width: 1280px) 240px, (min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <UserRound aria-hidden className="absolute inset-0 m-auto size-16 text-brand-400" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-lg font-bold">{student.firstName}</h3>
        {student.funding.status === "funded" && (
          <span className="mt-1 inline-flex w-fit items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800"><BadgeCheck className="size-3.5" aria-hidden />{t.statuses.funded}</span>
        )}
        <p className="text-sm text-ink-500">{facts.join(" · ")}</p>
        <p className="mt-2 text-sm font-semibold text-ink-800 tabular-nums">{formatMoney(student.goalMinor, "USD", intlLocale)}</p>
        <p className="text-xs text-ink-500">{t.monthlyAmount}</p>
        <div className="mt-auto pt-4">
          <span className={buttonStyles({ variant: student.funding.status === "funded" ? "outline" : "donate", className: "w-full" })}>{student.funding.status === "funded" ? t.statuses.funded : t.sponsorMe}</span>
        </div>
      </div>
    </LocalizedLink>
  );
}
