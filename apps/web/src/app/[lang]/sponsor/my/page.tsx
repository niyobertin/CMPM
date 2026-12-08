import type { Metadata } from "next";
import { LogOut, Receipt, UserRound } from "lucide-react";
import Image from "next/image";
import { Suspense } from "react";
import { formatMoney } from "@cmp/shared/donations/config";
import { intlLocales, type Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import { getSponsorPortal, type SponsorPortal } from "@/lib/sponsor-session";
import { FundingProgress } from "@/components/sponsorship/funding-progress";
import { Section } from "@/components/ui/layout";
import { LocalizedLink } from "@/components/ui/localized-link";
import { sponsorSignOut } from "./actions";
import { LetterButton } from "./letter-button";
import { AccountPanel } from "./account-panel";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Per-visitor page (session cookie), so it is rendered on request. */
export const instant = false;

type Props = { searchParams: Promise<{ expired?: string; google?: string }> };

export default function SponsorPortalPage(props: Props) {
  return (
    <Section tone="sand">
      <Suspense fallback={<div className="mx-auto h-72 max-w-3xl animate-pulse rounded-3xl bg-white" />}>
        <Portal {...props} />
      </Suspense>
    </Section>
  );
}

async function Portal({ searchParams }: Props) {
  const [{ expired, google }, t, locale, portal] = await Promise.all([searchParams, getDictionary(), getLocale(), getSponsorPortal()]);
  if (!portal) {
    const notice = expired ? t.portal.expired : google === "off" ? t.portal.googleOff : google === "failed" ? t.portal.googleFailed : undefined;
    return (
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-6 shadow-card sm:p-8">
        <h1 className="text-3xl font-extrabold">{t.portal.title}</h1>
        <p className="mt-2 mb-6 text-ink-600">{t.portal.intro}</p>
        <AccountPanel t={t.portal} locale={locale} notice={notice} />
      </div>
    );
  }
  return <Dashboard portal={portal} t={t} locale={locale} />;
}

function Dashboard({ portal, t, locale }: { portal: SponsorPortal; t: Dictionary; locale: Locale }) {
  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold">{fill(t.portal.hello, { name: portal.name })}</h1>
        <form action={sponsorSignOut}>
          <input type="hidden" name="locale" value={locale} />
          <button className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900"><LogOut className="size-4" aria-hidden /> {t.portal.signOut}</button>
        </form>
      </div>
      <section>
        <h2 className="mb-4 text-2xl font-bold">{t.portal.children}</h2>
        {portal.children.length === 0 ? <p className="rounded-2xl bg-white p-6 text-ink-600">{t.portal.noChildren}</p> : (
          <div className="grid gap-6 md:grid-cols-2">
            {portal.children.map((child) => <ChildPanel key={child.fullName} child={child} t={t} locale={locale} />)}
          </div>
        )}
      </section>
      <section>
        <h2 className="mb-4 text-2xl font-bold">{t.portal.gifts}</h2>
        {portal.gifts.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-ink-600">
            <p>{t.portal.noGiftsYet}</p>
            <LocalizedLink href="/sponsor" className="mt-3 inline-block font-semibold text-brand-700 hover:underline">{t.portal.sponsorCta} →</LocalizedLink>
          </div>
        ) : (
        <ul className="divide-y divide-ink-100 rounded-2xl bg-white shadow-card">
          {portal.gifts.map((gift) => (
            <li key={gift.reference} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
              <span className="font-semibold tabular-nums">{formatMoney(gift.amountMinor, gift.currency, intlLocales[locale])}</span>
              <span className="text-ink-600">{formatDate(gift.createdAt, locale)}{gift.forChild ? ` · ${fill(t.portal.forChild, { name: gift.forChild })}` : ""}</span>
              <LocalizedLink href={`/donate/receipt/${gift.reference}?t=${gift.receiptToken}`} className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"><Receipt className="size-4" aria-hidden /> {t.portal.receipt}</LocalizedLink>
            </li>
          ))}
        </ul>
        )}
      </section>
    </div>
  );
}

function ChildPanel({ child, t, locale }: { child: SponsorPortal["children"][number]; t: Dictionary; locale: Locale }) {
  return (
    <article className="overflow-hidden rounded-2xl bg-white shadow-card">
      <div className="flex gap-4 p-5">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-brand-50">
          {child.photoUrl ? <Image src={child.photoUrl} alt={child.fullName} fill sizes="80px" className="object-cover" /> : <UserRound className="absolute inset-0 m-auto size-10 text-brand-200" aria-hidden />}
        </div>
        <div>
          <h3 className="text-lg font-bold">{child.fullName}</h3>
          <p className="text-sm text-ink-500">{[child.school, child.className].filter(Boolean).join(" · ")}</p>
          {child.code && <LocalizedLink href={`/sponsor/child/${child.code}`} className="text-sm font-semibold text-brand-700 hover:underline">{t.portal.viewPage}</LocalizedLink>}
        </div>
      </div>
      <div className="px-5 pb-4">
        <LetterButton studentId={child.id} childName={child.fullName} locale={locale} t={t.portal} />
      </div>
      <div className="space-y-4 px-5 pb-5">
        <FundingProgress student={child} t={t.child} intlLocale={intlLocales[locale]} />
        <ChildLetters letters={child.letters} t={t.portal} locale={locale} />
        {child.updates.map((update) => (
          <div key={update.id} className="rounded-xl bg-sand-50 p-3 text-sm">
            <p className="text-xs font-semibold text-brand-700 uppercase">{formatDate(update.createdAt, locale)}</p>
            <p className="font-semibold">{update.title}</p>
            <p className="text-ink-700">{update.body}</p>
          </div>
        ))}
      </div>
    </article>
  );
}

function ChildLetters({ letters, t, locale }: { letters: SponsorPortal["children"][number]["letters"]; t: Dictionary["portal"]; locale: Locale }) {
  if (letters.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 text-sm font-semibold text-ink-700">{t.yourLetters}</h4>
      <ul className="space-y-1 text-sm">
        {letters.map((letter) => (
          <li key={letter.id} className="flex items-center gap-2">
            <span className={letter.status === "delivered" ? "rounded-full bg-success/10 px-2 py-0.5 text-xs font-semibold text-success" : "rounded-full bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-600"}>
              {letter.status === "delivered" ? t.letterDelivered : t.letterSentStatus}
            </span>
            <span className="min-w-0 flex-1 truncate">{letter.subject}</span>
            <span className="text-xs text-ink-500">{formatDate(letter.createdAt, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
