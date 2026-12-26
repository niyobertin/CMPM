import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import type { SponsoredChild } from "@/lib/sponsor-session";
import { formatUsd } from "@cmp/shared/donations/config";
import { StatusBadge, type BadgeTone } from "@/components/admin/status-badge";
import { ChildPhoto } from "@/components/sponsorship/child-photo";
import { LocalizedLink } from "@/components/ui/localized-link";
import { ChildLetters } from "./child-letters";
import { LetterButton } from "./letter-button";
import { formatTotals } from "./portal-format";

type ChildPanelProps = { child: SponsoredChild; t: Dictionary; locale: Locale };

/** One supported child: who they are, what this sponsor gave, funding, letters and news. */
export function ChildPanel({ child, t, locale }: ChildPanelProps) {
  return (
    <article className="overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
      <ChildHeader child={child} t={t.portal} locale={locale} ageLabel={t.child.age} />
      <Agreement child={child} t={t.portal} locale={locale} />
      <div className="px-5 pb-4">
        <LetterButton studentId={child.id} childName={child.fullName} locale={locale} t={t.portal} />
      </div>
      <div className="space-y-4 px-5 pb-5">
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

function ChildHeader({ child, t, locale, ageLabel }: { child: SponsoredChild; t: Dictionary["portal"]; locale: Locale; ageLabel: string }) {
  const given = formatTotals(child.given, intlLocales[locale]);
  return (
    <div className="flex gap-4 p-5">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-brand-50">
        <ChildPhoto src={child.photoUrl} alt={child.fullName} sizes="80px" />
      </div>
      <div className="min-w-0">
        <h3 className="text-lg font-bold">{child.fullName}</h3>
        <p className="text-sm text-ink-500">{[child.age ? fill(ageLabel, { age: String(child.age) }) : "", child.school, child.className].filter(Boolean).join(" · ")}</p>
        {given && <p className="mt-1 text-sm font-semibold text-ink-800">{fill(t.youGave, { amount: given })}</p>}
        {child.since && <p className="text-xs text-ink-500">{fill(t.since, { date: formatDate(child.since, locale) })}</p>}
        {child.code && <LocalizedLink href={`/sponsor/child/${child.code}`} className="text-sm font-semibold text-brand-700 hover:underline">{t.viewPage}</LocalizedLink>}
      </div>
    </div>
  );
}

const sponsorshipTones: Record<string, BadgeTone> = { pending: "pending", active: "active", paused: "draft", completed: "closed", cancelled: "cancelled", archived: "archived" };

/** The agreement and, separately, how the latest payment stands. */
function Agreement({ child, t, locale }: { child: SponsoredChild; t: Dictionary["portal"]; locale: Locale }) {
  const { sponsorship, paymentStatus } = child;
  const l = t.ledger;
  return (
    <dl className="grid grid-cols-2 gap-3 px-5 pb-4 text-sm">
      <div>
        <dt className="text-ink-500">{l.sponsorship}</dt>
        <dd>{sponsorship ? <StatusBadge tone={sponsorshipTones[sponsorship.status] ?? "draft"}>{l.statuses[sponsorship.status]}</StatusBadge> : l.none}</dd>
      </div>
      <div>
        <dt className="text-ink-500">{l.payment}</dt>
        <dd>{paymentStatus ? <StatusBadge tone={paymentStatus === "rejected" ? "failed" : paymentStatus}>{t.paymentStatuses[paymentStatus]}</StatusBadge> : l.none}</dd>
      </div>
      <div>
        <dt className="text-ink-500">{l.amount}</dt>
        <dd className="font-semibold tabular-nums">{sponsorship ? formatUsd(sponsorship.amountMinor, sponsorship.currency, intlLocales[locale]) : l.none}{sponsorship?.frequency === "monthly" && ` · ${t.monthly}`}</dd>
      </div>
      <div>
        <dt className="text-ink-500">{l.started}</dt>
        <dd className="font-semibold">{sponsorship?.startedAt ? formatDate(sponsorship.startedAt, locale) : l.none}</dd>
      </div>
    </dl>
  );
}
