import { formatMoney } from "@cmp/shared/donations/config";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import { siteConfig } from "@/config/site";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import type { SponsorGift, SponsorPortal } from "@/lib/sponsor-session";
import { PrintButton } from "@/components/donate/print-button";
import { LocalizedLink } from "@/components/ui/localized-link";
import { confirmedGifts, formatTotals, totalsOf } from "../portal-format";

type StatementProps = { portal: SponsorPortal; year: string; t: Dictionary; locale: Locale };

/** Letter-style statement: who gave, every confirmed gift that year, totals per currency, thanks. */
export function Statement({ portal, year, t, locale }: StatementProps) {
  const gifts = confirmedGifts(portal.gifts).filter((gift) => gift.createdAt.startsWith(year)).reverse();
  const s = t.portal.statement;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <LocalizedLink href="/sponsor/my?tab=receipts" className="inline-flex items-center gap-2 text-body font-semibold text-ink-600 hover:text-ink-900"><ArrowLeft className="size-4" aria-hidden /> {t.portal.nav.receipts}</LocalizedLink>
        <PrintButton label={t.donation.receipt.print} />
      </div>
      <article className="rounded-xl border border-ink-100 bg-white p-6 shadow-xs sm:p-10 print:border-0 print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-ink-100 pb-6">
          <Image src={siteConfig.logo} alt={siteConfig.name} {...siteConfig.logoSize} className="h-12 w-auto" />
          <div className="text-right text-caption text-ink-600">
            <p className="text-body font-bold text-ink-900">{siteConfig.name}</p>
            <p>{siteConfig.charityNote}</p>
          </div>
        </header>
        <h1 className="mt-6 text-heading font-extrabold">{fill(s.title, { year })}</h1>
        <dl className="mt-4 grid gap-1 text-body sm:grid-cols-2">
          <div><dt className="inline text-ink-500">{s.sponsor}: </dt><dd className="inline font-semibold">{portal.name} · {portal.email}</dd></div>
          <div><dt className="inline text-ink-500">{s.gifts}: </dt><dd className="inline font-semibold">{gifts.length}</dd></div>
        </dl>
        {gifts.length === 0 ? <p className="mt-8 text-ink-600">{fill(s.empty, { year })}</p> : <GiftTable gifts={gifts} t={t} locale={locale} />}
        <p className="mt-8 text-ink-700">{t.donation.receipt.thanks}</p>
        <p className="mt-2 text-caption text-ink-500">{t.donation.receipt.noGoods} {s.note}</p>
      </article>
    </div>
  );
}

function GiftTable({ gifts, t, locale }: { gifts: SponsorGift[]; t: Dictionary; locale: Locale }) {
  const s = t.portal.statement;
  const purposes: Record<string, string> = t.donation.purposes;
  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full text-left text-body">
        <thead className="border-b border-ink-200 text-caption text-ink-500 uppercase">
          <tr><th className="py-2 pr-4">{s.date}</th><th className="py-2 pr-4">{s.for}</th><th className="py-2 pr-4">{s.receipt}</th><th className="py-2 text-right">{s.amount}</th></tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {gifts.map((gift) => (
            <tr key={gift.reference}>
              <td className="py-2 pr-4 whitespace-nowrap">{formatDate(gift.createdAt, locale)}</td>
              <td className="py-2 pr-4">{gift.forChild ?? purposes[gift.purpose] ?? gift.purpose}</td>
              <td className="py-2 pr-4 whitespace-nowrap">{gift.receiptNumber ? `R-${String(gift.receiptNumber).padStart(6, "0")}` : gift.reference}</td>
              <td className="py-2 text-right font-semibold whitespace-nowrap tabular-nums">{formatMoney(gift.amountMinor, gift.currency, intlLocales[locale])}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t-2 border-ink-200">
          <tr><td colSpan={3} className="py-3 font-bold">{s.total}</td><td className="py-3 text-right font-extrabold whitespace-nowrap tabular-nums">{formatTotals(totalsOf(gifts), intlLocales[locale])}</td></tr>
        </tfoot>
      </table>
    </div>
  );
}
