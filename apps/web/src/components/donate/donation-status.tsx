"use client";

import { CheckCircle2, CreditCard, Receipt, Smartphone, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatUsd, fromMinor } from "@cmp/shared/donations/config";
import type { DonorDonation } from "@/content/donation-view";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { CancelPaymentButton } from "./cancel-payment-button";
import { PaymentSuccessModal } from "./payment-success-modal";
import { StatusPoller } from "./status-poller";

type Props = { donation: DonorDonation; token: string; t: Dictionary["donation"]; locale: Locale; /** Page the donor gave from (already checked to be on this site). */ returnTo?: string | null };

/** Thank-you page body: pending (phone or card), succeeded or failed. */
export function DonationStatusCard({ donation, token, t, locale, returnTo }: Props) {
  const router = useRouter();
  const amount = formatUsd(donation.amountMinor, donation.currency, intlLocales[locale]);
  const [successModalOpen, setSuccessModalOpen] = useState(donation.status === "succeeded");
  const [handledStatus, setHandledStatus] = useState(donation.status);

  // React's "adjust state when props change" pattern; no cascading effect render.
  if (donation.status !== handledStatus) {
    setHandledStatus(donation.status);
    if (donation.status === "succeeded") setSuccessModalOpen(true);
  }

  const showingSuccessModal = donation.status === "succeeded" && successModalOpen;
  return (
    <>
      {!showingSuccessModal && (
        <div className="mx-auto max-w-xl space-y-6 rounded-3xl border border-ink-100 bg-white p-6 text-center shadow-card sm:p-10">
          <StatusBody donation={donation} token={token} t={t} amount={amount} returnTo={returnTo} />
          <p className="text-sm text-ink-500">
            {t.status.reference}: <strong className="font-mono text-ink-900">{donation.reference}</strong>
          </p>
        </div>
      )}
      <PaymentSuccessModal donation={donation} t={t} locale={locale} open={showingSuccessModal} onClose={() => (returnTo ? router.push(returnTo) : setSuccessModalOpen(false))} />
    </>
  );
}

function StatusBody({ donation, token, t, amount, returnTo }: Omit<Props, "locale"> & { amount: string }) {
  if (donation.status === "succeeded") {
    return (
      <>
        <Headline icon={CheckCircle2} tone="text-brand-600" title={t.status.succeededTitle} text={fill(t.status.succeededText, { amount })} />
        <ButtonLink href={`/donate/receipt/${donation.reference}?t=${token}`} variant="outline"><Receipt className="size-4" aria-hidden /> {t.status.viewReceipt}</ButtonLink>
        {returnTo && <Link href={returnTo} className={buttonStyles({ variant: "ghost" })}>{t.status.backToPage}</Link>}
      </>
    );
  }
  if (donation.status !== "pending") {
    return (
      <>
        <Headline icon={TriangleAlert} tone="text-danger" title={t.status.failedTitle} text={donation.method === "card" ? t.status.failedCardText : t.status.failedMomoText} />
        <ButtonLink href={retryHref(donation)} variant="donate">{t.status.tryAgain}</ButtonLink>
      </>
    );
  }
  if (donation.method === "card") {
    return (
      <>
        <Headline icon={CreditCard} tone="text-brand-600" title={t.status.pendingCardTitle} text={t.status.pendingCardText} />
        <StatusPoller reference={donation.reference} token={token} label={t.status.checking} />
        {donation.checkoutUrl && <ButtonLink href={donation.checkoutUrl} variant="outline">{t.status.resumePayment}</ButtonLink>}
      </>
    );
  }
  return (
    <>
      <Headline icon={Smartphone} tone="text-accent-700" title={t.status.pendingPhoneTitle} text={fill(t.status.pendingPhoneText, { phone: donation.payerPhone ?? "" })} />
      <StatusPoller reference={donation.reference} token={token} label={t.status.checking} />
      <CancelPaymentButton reference={donation.reference} token={token} label={t.status.cancelPayment} failedMessage={t.status.cancelFailed} />
    </>
  );
}

/** Back to the donate form with the failed gift's amount (in the currency it was given in), frequency, purpose and method filled in. */
function retryHref(donation: DonorDonation): string {
  const params = new URLSearchParams({
    amount: String(fromMinor(donation.amountMinor, donation.currency)),
    currency: donation.currency,
    frequency: donation.frequency,
    purpose: donation.purpose,
    method: donation.method,
  });
  return `/donate?${params}#give`;
}

function Headline({ icon: Icon, tone, title, text }: { icon: typeof CheckCircle2; tone: string; title: string; text: string }) {
  return (
    <div className="space-y-3">
      <Icon className={`mx-auto size-14 ${tone}`} strokeWidth={1.5} aria-hidden />
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="text-lg text-ink-600">{text}</p>
    </div>
  );
}
