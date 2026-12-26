import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getMomoCountries, getPaymentMethods } from "@/content/donations";
import { getPublicStudent, type PublicStudent } from "@/content/students";
import { formatMoney } from "@cmp/shared/donations/config";
import { intlLocales } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import { getSponsorPortal } from "@/lib/sponsor-session";
import { ChildPhoto } from "@/components/sponsorship/child-photo";
import { ShareChild } from "@/components/sponsorship/share-child";
import { SponsorChildButton } from "@/components/sponsorship/sponsor-child-button";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { ChildProfileSkeleton } from "@/components/sections/loading-skeletons";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { trail } from "@/lib/trail";

/** Rendered per request (private or live data), so the page may block instead of prerendering a shell. */
export const instant = false;

type Props = { params: Promise<{ code: string; lang: string }> };

/** Link previews carry the child's name; the page is never indexed. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ code }, t] = await Promise.all([params, getDictionary()]);
  const student = await getPublicStudent(code);
  if (!student) return { robots: { index: false } };
  const title = fill(t.child.title, { name: student.fullName });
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
  const [t, locale, student, methods, countries] = await Promise.all([getDictionary(), getLocale(), getPublicStudent(code), getPaymentMethods(), getMomoCountries()]);
  if (!student) notFound();
  // A fully sponsored child takes no new sponsor; those already supporting them can still give.
  const canGive = student.funding.available || Boolean((await getSponsorPortal())?.children.some((child) => child.id === student.id));
  return (
    <>
      <Section tone="sand">
        <Breadcrumbs {...trail(t, fill(t.child.title, { name: student.fullName }), { href: "/sponsor", label: t.nav.sponsor })} className="mb-8" />
        <div className="grid items-start gap-10 lg:grid-cols-2">
          <Profile student={student} t={t.child} />
          <div className="space-y-6 rounded-3xl bg-white p-6 shadow-card sm:p-8">
            <h1 className="text-3xl font-semibold">{fill(t.child.title, { name: student.fullName })}</h1>
            <MonthlyAmount student={student} t={t.child} intlLocale={intlLocales[locale]} />
            <div className="space-y-3 border-t border-ink-100 pt-6">
              {canGive ? (
              <SponsorChildButton t={t.donation} methods={methods} countries={countries} studentId={student.id} amountMinor={student.goalMinor} label={fill(t.child.title, { name: student.fullName })}
                description={`${formatMoney(student.goalMinor, "USD", intlLocales[locale])} · ${t.child.giveText}`} />
              ) : (
                <p className="rounded-xl bg-brand-50 p-4 text-center font-semibold text-brand-800">{fill(t.child.taken, { name: student.fullName })}</p>
              )}
              <p className="text-center text-sm text-ink-600">
                <LocalizedLink href="/donate?purpose=student#give" className="font-semibold text-brand-700 hover:underline">{t.child.generalFund}</LocalizedLink>
              </p>
            </div>
            <ShareChild message={fill(t.child.shareText, { name: student.fullName })} t={t.child} />
          </div>
        </div>
      </Section>
      {student.updates.length > 0 && (
        <Section>
          <Updates student={student} t={t} locale={locale} />
        </Section>
      )}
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
        <ChildPhoto src={student.photoUrl} alt={student.fullName} className="object-contain" priority sizes="(min-width: 1024px) 50vw, 100vw" />
      </div>
      <dl className="flex flex-wrap gap-x-6 gap-y-2">
        {facts.map(([label, value]) => <div key={label}><dt className="text-xs text-ink-500 uppercase">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
      </dl>
      <About student={student} t={t} />
      <p className="text-xs text-ink-500">{t.privacy}</p>
    </div>
  );
}

/** "About {name}": a sentence from the age and grade, what the child likes, their dream and the family story. Only fields that are filled in appear. */
function About({ student, t }: { student: PublicStudent; t: Dictionary["child"] }) {
  const { fullName, age, className, background, dream } = student;
  const intro = age && className ? t.aboutAgeGrade : age ? t.aboutAge : className ? t.aboutGrade : "";
  const favorites = [
    [t.favSubject, student.favoriteSubject],
    [t.favColour, student.favoriteColour],
    [t.favFood, student.favoriteFood],
    [t.favGame, student.favoriteGame],
  ].filter(([, value]) => value);
  if (!intro && favorites.length === 0 && !dream && !background) return null;
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">{fill(t.story, { name: fullName })}</h2>
      {intro && <p className="leading-relaxed text-ink-700">{fill(intro, { name: fullName, age: String(age ?? ""), grade: className })}</p>}
      {favorites.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-ink-500 uppercase">{t.favoritesTitle}</h3>
          <dl className="grid grid-cols-2 gap-3">
            {favorites.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white p-3 shadow-card"><dt className="text-xs text-ink-500">{label}</dt><dd className="font-semibold">{value}</dd></div>
            ))}
          </dl>
        </div>
      )}
      {dream && (
        <p className="rounded-xl bg-accent-500/10 p-4 text-accent-800"><span className="text-xs font-semibold uppercase">{t.dreamLabel}</span><span className="mt-0.5 block text-lg font-semibold">{dream}</span></p>
      )}
      {background && <p className="whitespace-pre-line leading-relaxed text-ink-700">{background}</p>}
    </div>
  );
}

function MonthlyAmount({ student, t, intlLocale }: { student: PublicStudent; t: Dictionary["child"]; intlLocale: string }) {
  if (student.goalMinor <= 0) return null;
  const usd = formatMoney(student.goalMinor, "USD", intlLocale);
  return (
    <div>
      <h2 className="mb-2 font-bold">{t.monthlyAmount}</h2>
      <p className="text-2xl font-semibold tabular-nums">{usd}</p>
    </div>
  );
}

function Updates({ student, t, locale }: { student: PublicStudent; t: Dictionary; locale: Parameters<typeof formatDate>[1] }) {
  return (
    <div className="mx-auto mt-16 max-w-2xl">
      <h2 className="text-2xl font-semibold">{t.child.updates}</h2>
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
