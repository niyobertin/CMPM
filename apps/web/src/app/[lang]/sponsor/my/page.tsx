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
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Per-visitor page (session cookie), so it is rendered on request. */
export const instant = false;

type Props = { searchParams: Promise<{ expired?: string }> };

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
  const [{ expired }, t, locale, portal] = await Promise.all([searchParams, getDictionary(), getLocale(), getSponsorPortal()]);
  if (!portal) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 shadow-card">
        <h1 className="text-3xl font-extrabold">{t.portal.title}</h1>
        <p className="mt-2 mb-6 text-ink-600">{t.portal.intro}</p>
        {expired && <p role="alert" className="mb-4 rounded-lg bg-accent-500/10 px-3 py-2 text-sm text-accent-700">{t.portal.expired}</p>}
        <SignInForm t={t.portal} />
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
        <ul className="divide-y divide-ink-100 rounded-2xl bg-white shadow-card">
          {portal.gifts.map((gift) => (
            <li key={gift.reference} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
              <span className="font-semibold tabular-nums">{formatMoney(gift.amountMinor, gift.currency, intlLocales[locale])}</span>
              <span className="text-ink-600">{formatDate(gift.createdAt, locale)}{gift.forChild ? ` · ${fill(t.portal.forChild, { name: gift.forChild })}` : ""}</span>
              <LocalizedLink href={`/donate/receipt/${gift.reference}?t=${gift.receiptToken}`} className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"><Receipt className="size-4" aria-hidden /> {t.portal.receipt}</LocalizedLink>
            </li>
          ))}
        </ul>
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
      <div className="space-y-4 px-5 pb-5">
        <FundingProgress student={child} t={t.child} intlLocale={intlLocales[locale]} />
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
