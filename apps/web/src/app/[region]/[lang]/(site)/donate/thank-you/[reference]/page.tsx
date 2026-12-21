import type { Metadata } from "next";
import { Suspense } from "react";
import { safeReturnPath } from "@cmp/shared/donations/return-path";
import { getDonorDonation } from "@/content/donation-view";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { DonationStatusCard } from "@/components/donate/donation-status";
import { Section } from "@/components/ui/layout";
import { ThankYouSkeleton } from "@/components/sections/loading-skeletons";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { trail } from "@/lib/trail";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Rendered per request (private or live data), so the page may block instead of prerendering a shell. */
export const instant = false;

type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ t?: string; r?: string }> };

export default function ThankYouPage(props: Props) {
  return (
    <Section tone="sand">
      <Suspense fallback={<ThankYouSkeleton />}>
        <Status {...props} />
      </Suspense>
    </Section>
  );
}

async function Status({ params, searchParams }: Props) {
  const [{ reference }, { t: token, r }, t, locale] = await Promise.all([params, searchParams, getDictionary(), getLocale()]);
  const donation = await getDonorDonation(reference, token);
  if (!donation || !token) return <p className="text-center text-lg text-ink-600">{t.donation.status.notFound}</p>;
  return (
    <>
      <Breadcrumbs {...trail(t, donation.reference, { href: "/donate", label: t.nav.donate })} className="mx-auto mb-6 max-w-xl" />
      <DonationStatusCard donation={donation} token={token} t={t.donation} locale={locale} returnTo={safeReturnPath(r)} />
    </>
  );
}
