import { formatMoney } from "@cmp/shared/donations/config";
import { io } from "next/cache";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import type { SponsorGift } from "@/lib/sponsor-session";
import { Panel } from "@/components/admin/panel";
import { confirmedGifts, mainCurrency } from "./portal-format";

const MONTHS = 12;
const monthKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali", year: "numeric", month: "2-digit" });

type Month = { key: string; label: string; amount: number };

/** The last twelve months, oldest first, with what was given in each (one currency). */
function givingByMonth(gifts: SponsorGift[], currency: string, locale: Locale): Month[] {
  const label = new Intl.DateTimeFormat(intlLocales[locale], { timeZone: "Africa/Kigali", month: "short" });
  const now = new Date();
  const months = Array.from({ length: MONTHS }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - index), 15);
    return { key: monthKey.format(date), label: label.format(date), amount: 0 };
  });
  for (const gift of gifts) {
    const month = months.find((m) => m.key === monthKey.format(new Date(gift.createdAt)));
    if (month && gift.currency === currency) month.amount += gift.amountMinor;
  }
  return months;
}

type GivingChartProps = { gifts: SponsorGift[]; t: Dictionary["portal"]; locale: Locale; className?: string };

/** Bar chart of confirmed gifts per month, drawn with plain elements so it costs no JavaScript. */
export async function GivingChart({ gifts, t, locale, className }: GivingChartProps) {
  const confirmed = confirmedGifts(gifts);
  const currency = mainCurrency(confirmed);
  if (!currency) return null;
  await io(); // the months depend on today's date, so this is worked out per request

  const months = givingByMonth(confirmed, currency, locale);
  const peak = Math.max(...months.map((m) => m.amount), 1);
  return (
    <Panel title={t.chartTitle} description={fill(t.chartCurrency, { currency })} className={className}>
      <ol className="flex h-48 items-end gap-1 sm:gap-2">
        {months.map((month) => (
          <li key={month.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="sr-only">{`${month.label}: ${formatMoney(month.amount, currency, intlLocales[locale])}`}</span>
            <div aria-hidden className="w-full rounded-t-md bg-brand-600" style={{ height: `${(month.amount / peak) * 100}%`, minHeight: month.amount > 0 ? "4px" : "0" }} />
            <span aria-hidden className="text-xs text-ink-500">{month.label}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
