import type { Metadata } from "next";
import { Suspense } from "react";
import { getDonorDonation } from "@/content/donation-view";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { DonationStatusCard } from "@/components/donate/donation-status";
import { Section } from "@/components/ui/layout";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Rendered per request (private or live data), so the page may block instead of prerendering a shell. */
export const instant = false;

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ t?: string }> };

export default function ThankYouPage(props: Props) {
  return (
    <Section tone="sand">
      <Suspense fallback={<div className="mx-auto h-80 max-w-xl animate-pulse rounded-3xl bg-white" />}>
        <Status {...props} />
      </Suspense>
    </Section>
  );
}

async function Status({ params, searchParams }: Props) {
  const [{ reference }, { t: token }, t, locale] = await Promise.all([params, searchParams, getDictionary(), getLocale()]);
  const donation = await getDonorDonation(reference, token);
  if (!donation || !token) return <p className="text-center text-lg text-ink-600">{t.donation.status.notFound}</p>;
  return <DonationStatusCard donation={donation} token={token} t={t.donation} locale={locale} />;
}
