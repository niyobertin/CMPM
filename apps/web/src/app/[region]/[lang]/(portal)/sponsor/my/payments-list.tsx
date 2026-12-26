import { Receipt } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import type { SponsorGift } from "@/lib/sponsor-session";
import { StatusBadge } from "@/components/admin/status-badge";
import { LocalizedLink } from "@/components/ui/localized-link";
import { PagedList } from "@/components/ui/paged-list";
import { formatGift } from "./portal-format";

type PaymentsListProps = { gifts: SponsorGift[]; t: Dictionary; locale: Locale };

/** Payment history: amount, status, what it was for, method, reference and a receipt once confirmed. */
export function PaymentsList({ gifts, t, locale }: PaymentsListProps) {
  return (
    <PagedList listClassName="-my-2 divide-y divide-ink-100" labels={t.pagination}>
      {gifts.map((gift) => <PaymentRow key={gift.reference} gift={gift} t={t} locale={locale} />)}
    </PagedList>
  );
}

function PaymentRow({ gift, t, locale }: { gift: SponsorGift; t: Dictionary; locale: Locale }) {
  const purposes: Record<string, string> = t.donation.purposes;
  const methods: Record<string, string> = t.donation.methods;
  const beneficiary = gift.forChild ? fill(t.portal.forChild, { name: gift.forChild }) : (purposes[gift.purpose] ?? gift.purpose);
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3 text-body">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-base font-bold tabular-nums">{formatGift(gift, intlLocales[locale])}</span>
          <StatusBadge tone={gift.status === "rejected" ? "failed" : gift.status}>{t.portal.paymentStatuses[gift.status]}</StatusBadge>
          {gift.frequency === "monthly" && <StatusBadge tone="approved">{t.portal.monthly}</StatusBadge>}
        </p>
        <p className="mt-1 text-ink-700">{beneficiary}</p>
        <p className="mt-1 text-xs text-ink-500">
          {[formatDate(gift.createdAt, locale), methods[gift.method] ?? gift.method, fill(t.portal.reference, { reference: gift.reference })].join(" · ")}
        </p>
        {gift.rejectionReason && <p className="mt-1 text-danger">{t.portal.ledger.reason}: {gift.rejectionReason}</p>}
        <GiftDetails gift={gift} t={t} locale={locale} method={methods[gift.method] ?? gift.method} child={gift.forChild ?? (purposes[gift.purpose] ?? gift.purpose)} />
      </div>
      {gift.receiptToken && (
        <LocalizedLink href={`/donate/receipt/${gift.reference}?t=${gift.receiptToken}`} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
          <Receipt className="size-4" aria-hidden /> {t.portal.receipt}
        </LocalizedLink>
      )}
    </li>
  );
}

type GiftDetailsProps = { gift: SponsorGift; t: Dictionary; locale: Locale; method: string; child: string };

/** Every fact about one transaction, behind a disclosure so the list stays short. */
function GiftDetails({ gift, t, locale, method, child }: GiftDetailsProps) {
  const l = t.portal.ledger;
  const rows = [
    [l.reference, gift.reference],
    [l.child, child],
    [l.amount, formatGift(gift, intlLocales[locale])],
    [l.method, method],
    [l.date, formatDate(gift.createdAt, locale)],
    [l.status, t.portal.paymentStatuses[gift.status]],
    [l.reason, gift.rejectionReason ?? ""],
  ].filter(([, value]) => value);
  return (
    <details className="mt-2">
      <summary className="cursor-pointer font-semibold text-brand-700">{l.view}</summary>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {rows.map(([label, value]) => (
          <div key={label} className="contents"><dt className="text-ink-500">{label}</dt><dd className="break-words text-ink-900">{value}</dd></div>
        ))}
      </dl>
    </details>
  );
}
