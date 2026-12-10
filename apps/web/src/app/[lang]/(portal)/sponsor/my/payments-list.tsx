import { formatMoney } from "@cmp/shared/donations/config";
import { Receipt } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import type { SponsorGift } from "@/lib/sponsor-session";
import { StatusBadge } from "@/components/admin/status-badge";
import { LocalizedLink } from "@/components/ui/localized-link";
import { PagedList } from "@/components/ui/paged-list";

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
          <span className="text-base font-bold tabular-nums">{formatMoney(gift.amountMinor, gift.currency, intlLocales[locale])}</span>
          <StatusBadge tone={gift.status}>{t.portal.paymentStatuses[gift.status]}</StatusBadge>
          {gift.frequency === "monthly" && <StatusBadge tone="approved">{t.portal.monthly}</StatusBadge>}
        </p>
        <p className="mt-1 text-ink-700">{beneficiary}</p>
        <p className="mt-1 text-xs text-ink-500">
          {[formatDate(gift.createdAt, locale), methods[gift.method] ?? gift.method, fill(t.portal.reference, { reference: gift.reference })].join(" · ")}
        </p>
      </div>
      {gift.receiptToken && (
        <LocalizedLink href={`/donate/receipt/${gift.reference}?t=${gift.receiptToken}`} className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
          <Receipt className="size-4" aria-hidden /> {t.portal.receipt}
        </LocalizedLink>
      )}
    </li>
  );
}
