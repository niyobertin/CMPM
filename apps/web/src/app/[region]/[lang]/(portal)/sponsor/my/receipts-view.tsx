import { Download, FileText, ReceiptText } from "lucide-react";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { formatDate } from "@/lib/format";
import type { SponsorGift } from "@/lib/sponsor-session";
import { Panel } from "@/components/admin/panel";
import { EmptyState } from "@/components/ui/empty-state";
import { LocalizedLink } from "@/components/ui/localized-link";
import { confirmedGifts, formatGift, formatTotals, totalsOf } from "./portal-format";
import type { ViewProps } from "./portal-views";
import { ListPager } from "@/components/ui/list-pager";

/** Confirmed gifts grouped by year, newest first. */
function byYear(gifts: SponsorGift[]): [string, SponsorGift[]][] {
  const years = new Map<string, SponsorGift[]>();
  for (const gift of gifts) {
    const year = gift.createdAt.slice(0, 4);
    years.set(year, [...(years.get(year) ?? []), gift]);
  }
  return [...years].sort((a, b) => b[0].localeCompare(a[0]));
}

/** A receipt for every confirmed gift, with a total per year for the sponsor's records. */
export function ReceiptsView({ portal, params, t, locale }: ViewProps) {
  // One page of receipts, grouped by year; each year's total still counts every gift of that year.
  const confirmed = confirmedGifts(portal.gifts);
  const years = byYear(portal.pages?.receipts.items ?? confirmed);
  if (years.length === 0) return <Panel><EmptyState variant="bare" size="sm" icon={ReceiptText} title={t.empty.receipts.title} description={t.portal.noReceipts} /></Panel>;
  return (
    <div className="space-y-6">
      {years.map(([year, gifts]) => (
        <Panel key={year} title={year} description={fill(t.portal.yearTotal, { amount: formatTotals(totalsOf(confirmed.filter((gift) => gift.createdAt.startsWith(year))), intlLocales[locale]) })} actions={<StatementLink year={year} label={t.portal.statement.open} />}>
          <ul className="-my-2 divide-y divide-ink-100">
            {gifts.map((gift) => <ReceiptRow key={gift.reference} gift={gift} t={t.portal} locale={locale} />)}
          </ul>
        </Panel>
      ))}
      {portal.pages && <ListPager params={params} name="receipts" list={portal.pages.receipts} labels={t.pagination} />}
    </div>
  );
}

function ReceiptRow({ gift, t, locale }: { gift: SponsorGift; t: Dictionary["portal"]; locale: Locale }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-body">
      <span className="font-semibold tabular-nums">{formatGift(gift, intlLocales[locale])}</span>
      <span className="text-ink-600">{formatDate(gift.createdAt, locale)}</span>
      {gift.receiptNumber && <span className="text-ink-500">{fill(t.receiptNumber, { number: gift.receiptNumber })}</span>}
      {gift.receiptToken && (
        <LocalizedLink href={`/donate/receipt/${gift.reference}?t=${gift.receiptToken}`} className="ml-auto inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
          <Download className="size-4" aria-hidden /> {t.receipt}
        </LocalizedLink>
      )}
    </li>
  );
}

function StatementLink({ year, label }: { year: string; label: string }) {
  return (
    <LocalizedLink href={`/sponsor/my/statement?year=${year}`} className="inline-flex items-center gap-2 rounded-lg border-2 border-brand-700 px-3 py-1.5 text-body font-semibold whitespace-nowrap text-brand-700 hover:bg-brand-50">
      <FileText className="size-4" aria-hidden /> {label}
    </LocalizedLink>
  );
}
