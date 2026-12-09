import { CalendarHeart, Clock, FileText, HandHeart, HeartHandshake, KeyRound, Mail, PenLine, Receipt, ShieldCheck } from "lucide-react";
import { localeNames, intlLocales, isLocale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate, formatNumber } from "@/lib/format";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { Panel } from "@/components/admin/panel";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { LocalizedLink } from "@/components/ui/localized-link";
import { confirmedGifts, formatTotals, initials } from "./portal-format";
import type { ViewProps } from "./portal-views";
import { PasswordForm, ProfileForm } from "./profile-forms";
import { SignOutButton } from "./sign-out-button";

/** The sponsor's own page: who they are, the difference they make, their details and their security. */
export function ProfileView({ portal, t, locale }: ViewProps) {
  return (
    <div className="space-y-6">
      <ProfileHero portal={portal} t={t.portal} locale={locale} />
      <ImpactStats portal={portal} t={t.portal} locale={locale} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title={t.portal.detailsTitle} description={t.portal.detailsIntro}>
          <ProfileForm name={portal.name} email={portal.email} language={portal.account.locale} t={t.portal} />
        </Panel>
        <SecurityPanel portal={portal} t={t.portal} locale={locale} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Panel title={t.portal.dataTitle} description={t.portal.dataText}>
          <LocalizedLink href="/contact" className="inline-flex items-center gap-2 rounded-lg border-2 border-ink-200 px-4 py-2 text-body font-semibold text-ink-700 hover:border-brand-500">
            <FileText className="size-4" aria-hidden /> {t.portal.dataCta}
          </LocalizedLink>
        </Panel>
        <Panel title={t.portal.signOutTitle} description={t.portal.signOutHint}>
          <SignOutButton t={t.portal} locale={locale} className="rounded-lg border-2 border-danger/30 px-4 py-2 text-body font-semibold text-danger hover:bg-danger/5" />
        </Panel>
      </div>
    </div>
  );
}

type PartProps = { portal: SponsorPortal; t: Dictionary["portal"]; locale: ViewProps["locale"] };

/** Avatar, name, email and badges: sponsor since, email language, how they sign in. */
function ProfileHero({ portal, t, locale }: PartProps) {
  const { account } = portal;
  const firstGift = confirmedGifts(portal.gifts).at(-1)?.createdAt;
  const since = firstGift ?? account.memberSince;
  const language = isLocale(account.locale) ? localeNames[account.locale] : account.locale;
  const badges = [
    since && { icon: CalendarHeart, text: fill(t.sponsorSince, { date: formatDate(since, locale) }) },
    { icon: Mail, text: fill(t.emailsIn, { language }) },
    account.hasPassword && { icon: KeyRound, text: t.methodPassword },
    account.google && { icon: ShieldCheck, text: t.methodGoogle },
  ].filter((badge): badge is { icon: typeof Mail; text: string } => Boolean(badge));
  return (
    <section className="overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
      <div className="h-24 bg-gradient-to-r from-brand-800 via-brand-700 to-brand-500" aria-hidden />
      <div className="flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:px-6">
        <span className="-mt-12 grid size-24 shrink-0 place-items-center rounded-full border-4 border-white bg-accent-600 text-3xl font-extrabold text-white shadow-card">{initials(portal.name)}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-heading font-extrabold break-words">{portal.name}</h2>
          <p className="text-body break-words text-ink-600">{portal.email}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {badges.map(({ icon: Icon, text }) => (
              <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-caption font-semibold text-brand-800"><Icon className="size-3.5" aria-hidden /> {text}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** What their giving adds up to. */
function ImpactStats({ portal, t, locale }: PartProps) {
  const given = formatTotals(portal.totals, intlLocales[locale]).replaceAll(" + ", " · ") || "—";
  return (
    <StatGrid>
      <StatCard icon={HeartHandshake} label={t.statChildren} value={formatNumber(portal.children.length, locale)} href={`/${locale}/sponsor/my?tab=children`} />
      <StatCard icon={HandHeart} tone="accent" label={t.statGiven} value={given} />
      <StatCard icon={Receipt} tone="sky" label={t.statGifts} value={formatNumber(confirmedGifts(portal.gifts).length, locale)} href={`/${locale}/sponsor/my?tab=receipts`} />
      <StatCard icon={PenLine} tone="ink" label={t.statLetters} value={formatNumber(portal.account.lettersSent, locale)} />
    </StatGrid>
  );
}

function SecurityPanel({ portal, t, locale }: PartProps) {
  const { account } = portal;
  return (
    <Panel title={t.securityTitle} description={account.hasPassword ? t.securityIntro : t.securityNoPassword}>
      {account.lastLoginAt && (
        <p className="mb-4 flex items-center gap-2 rounded-lg bg-ink-50 px-3 py-2 text-body text-ink-700">
          <Clock className="size-4 text-ink-500" aria-hidden /> {fill(t.lastSignIn, { date: formatDate(account.lastLoginAt, locale) })}
        </p>
      )}
      <PasswordForm hasPassword={account.hasPassword} t={t} />
      <p className="mt-4 text-caption text-ink-500">
        {t.profileHelp} <LocalizedLink href="/contact" className="font-semibold text-brand-700 hover:underline">{t.contactCta}</LocalizedLink>
      </p>
    </Panel>
  );
}
