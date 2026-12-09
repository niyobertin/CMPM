import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { formatMoney } from "@cmp/shared/donations/config";
import { siteConfig } from "@/config/site";
import { getDonorDonation, type DonorDonation } from "@/content/donation-view";
import { intlLocales, type Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { PrintButton } from "@/components/donate/print-button";
import { Section } from "@/components/ui/layout";
import { ReceiptSkeleton } from "@/components/sections/loading-skeletons";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { trail } from "@/lib/trail";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Rendered per request (private or live data), so the page may block instead of prerendering a shell. */
export const instant = false;

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ t?: string }> };

export default function ReceiptPage(props: Props) {
  return (
    <Section>
      <Suspense fallback={<ReceiptSkeleton />}>
        <Receipt {...props} />
      </Suspense>
    </Section>
  );
}

async function Receipt({ params, searchParams }: Props) {
  const [{ reference }, { t: token }, t, locale] = await Promise.all([params, searchParams, getDictionary(), getLocale()]);
  const donation = await getDonorDonation(reference, token);
  if (!donation || donation.status !== "succeeded") return <p className="text-center text-lg text-ink-600">{t.donation.status.notFound}</p>;
  return (
    <>
      <Breadcrumbs {...trail(t, t.donation.receipt.title, { href: "/donate", label: t.nav.donate })} className="mx-auto mb-6 max-w-2xl print:hidden" />
      <ReceiptDocument donation={donation} t={t} locale={locale} />
    </>
  );
}

function ReceiptDocument({ donation, t, locale }: { donation: DonorDonation; t: Dictionary; locale: Locale }) {
  const r = t.donation.receipt;
  const rows: [string, string][] = [
    [r.number, `R-${String(donation.receiptNumber).padStart(6, "0")}`],
    [r.date, formatDate(donation.confirmedAt ?? donation.createdAt, locale)],
    [r.donor, donation.donorName ?? "—"],
    [r.amount, formatMoney(donation.amountMinor, donation.currency, intlLocales[locale])],
    [r.method, t.donation.methods[donation.method]],
    [r.purpose, t.donation.purposes[donation.purpose as keyof typeof t.donation.purposes] ?? donation.purpose],
    [r.frequency, t.donation.frequencies[donation.frequency]],
    [r.reference, donation.reference],
  ];
  return (
    <article className="mx-auto max-w-2xl rounded-2xl border border-ink-100 bg-white p-8 shadow-card print:border-0 print:shadow-none">
      <header className="flex items-start justify-between gap-6 border-b border-ink-100 pb-6">
        <Image src={siteConfig.logo} alt={siteConfig.name} {...siteConfig.logoSize} className="h-12 w-auto" />
        <div className="text-right text-sm text-ink-600">
          <p className="font-bold text-ink-900">{siteConfig.name}</p>
          <p>{siteConfig.charityNote}</p>
        </div>
      </header>
      <h1 className="mt-6 text-2xl font-extrabold">{r.title}</h1>
      {donation.isTest && <p className="mt-2 text-sm font-semibold text-accent-700">{t.donation.status.testNotice}</p>}
      <dl className="mt-6 divide-y divide-ink-100">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-2.5">
            <dt className="text-ink-600">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-ink-700">{r.thanks}</p>
      <p className="mt-2 text-sm text-ink-500">{r.noGoods}</p>
      <div className="mt-8 print:hidden"><PrintButton label={r.print} /></div>
    </article>
  );
}
