import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPaymentMethods } from "@/content/donations";
import { getPublicStudent, type PublicStudent } from "@/content/students";
import { intlLocales } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import { DonationWizard } from "@/components/donate/donation-wizard";
import { FundingProgress } from "@/components/sponsorship/funding-progress";
import { ShareChild } from "@/components/sponsorship/share-child";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { ChildProfileSkeleton } from "@/components/sections/loading-skeletons";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { trail } from "@/lib/trail";

/** Rendered per request (private or live data), so the page may block instead of prerendering a shell. */
export const instant = false;

type Props = { params: Promise<{ code: string; lang: string }> };

/** Link previews show the first name only; the page is never indexed. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ code }, t] = await Promise.all([params, getDictionary()]);
  const student = await getPublicStudent(code);
  if (!student) return { robots: { index: false } };
  const title = fill(t.child.title, { name: student.firstName });
  return { title, description: student.background.slice(0, 160), robots: { index: false }, openGraph: { title, images: student.photoUrl ? [student.photoUrl] : undefined } };
}

export default function ChildPage(props: Props) {
  return (
    <Suspense fallback={<ChildProfileSkeleton />}>
      <Child {...props} />
    </Suspense>
  );
}

async function Child({ params }: Props) {
  const { code } = await params;
  const [t, locale, student, methods] = await Promise.all([getDictionary(), getLocale(), getPublicStudent(code), getPaymentMethods()]);
  if (!student) notFound();
  return (
    <>
      <Section tone="sand">
        <Breadcrumbs {...trail(t, fill(t.child.title, { name: student.firstName }), { href: "/sponsor", label: t.nav.sponsor })} className="mb-8" />
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <Profile student={student} t={t.child} />
          <div className="space-y-6 rounded-3xl bg-white p-6 shadow-card sm:p-8">
            <h1 className="text-3xl font-extrabold">{fill(t.child.title, { name: student.firstName })}</h1>
            <FundingProgress student={student} t={t.child} intlLocale={intlLocales[locale]} />
            <Needs student={student} t={t.child} intlLocale={intlLocales[locale]} />
            <ShareChild message={fill(t.child.shareText, { name: student.firstName })} t={t.child} />
          </div>
        </div>
      </Section>
      <Section>
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-extrabold">{fill(t.child.giveTitle, { name: student.firstName })}</h2>
          <p className="mt-2 mb-6 text-lg text-ink-600">{t.child.giveText}</p>
          <Suspense>
            <DonationWizard t={t.donation} methods={methods} campaigns={[]} studentId={student.id} />
          </Suspense>
          <p className="mt-6 text-sm text-ink-600">
            <LocalizedLink href="/donate?purpose=student#give" className="font-semibold text-brand-700 hover:underline">{t.child.generalFund}</LocalizedLink>
          </p>
        </div>
        {student.updates.length > 0 && <Updates student={student} t={t} locale={locale} />}
      </Section>
    </>
  );
}

function Profile({ student, t }: { student: PublicStudent; t: Dictionary["child"] }) {
  const facts = [
    [t.ageLabel, student.age ? String(student.age) : ""],
    [t.class, student.className],
    [t.location, student.location],
    [t.giftsReceived, student.funding.donations > 0 ? String(student.funding.donations) : ""],
  ].filter(([, value]) => value);
  return (
    <div className="space-y-5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-brand-50 shadow-card">
        {student.photoUrl ? (
          <Image src={student.photoUrl} alt={student.firstName} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        ) : (
          <UserRound aria-hidden className="absolute inset-0 m-auto size-24 text-brand-200" />
        )}
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-2">
        {facts.map(([label, value]) => <div key={label}><dt className="text-xs text-ink-500 uppercase">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
      </dl>
      {student.background && (
        <div>
          <h2 className="text-xl font-bold">{fill(t.story, { name: student.firstName })}</h2>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-700">{student.background}</p>
        </div>
      )}
      <p className="text-xs text-ink-500">{t.privacy}</p>
    </div>
  );
}

function Needs({ student, t, intlLocale }: { student: PublicStudent; t: Dictionary["child"]; intlLocale: string }) {
  if (student.needs.length === 0) return null;
  const money = new Intl.NumberFormat(intlLocale, { style: "currency", currency: "RWF", maximumFractionDigits: 0 });
  return (
    <div>
      <h2 className="mb-2 font-bold">{t.needs}</h2>
      <ul className="divide-y divide-ink-100 text-sm">
        {student.needs.map((need) => <li key={need.category + need.label} className="flex justify-between py-2"><span>{need.label}</span><span className="font-semibold tabular-nums">{money.format(need.amount)}</span></li>)}
      </ul>
    </div>
  );
}

function Updates({ student, t, locale }: { student: PublicStudent; t: Dictionary; locale: Parameters<typeof formatDate>[1] }) {
  return (
    <div className="mx-auto mt-16 max-w-2xl">
      <h2 className="text-2xl font-extrabold">{t.child.updates}</h2>
      <ul className="mt-4 space-y-4">
        {student.updates.map((update) => (
          <li key={update.id} className="rounded-2xl border border-ink-100 p-5">
            <p className="text-xs font-semibold text-brand-700 uppercase">{formatDate(update.createdAt, locale)}</p>
            <h3 className="mt-1 font-bold">{update.title}</h3>
            <p className="mt-1 whitespace-pre-line text-ink-700">{update.body}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
