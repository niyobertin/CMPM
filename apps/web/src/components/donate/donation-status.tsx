import { CheckCircle2, CreditCard, Receipt, Smartphone, TriangleAlert } from "lucide-react";
import { formatMoney } from "@cmp/shared/donations/config";
import type { DonorDonation } from "@/content/donation-view";
import { intlLocales, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { ButtonLink } from "@/components/ui/button";
import { StatusPoller } from "./status-poller";

type Props = { donation: DonorDonation; token: string; t: Dictionary["donation"]; locale: Locale };

/** Thank-you page body: pending (phone or card), succeeded or failed. */
export function DonationStatusCard({ donation, token, t, locale }: Props) {
  const amount = formatMoney(donation.amountMinor, donation.currency, intlLocales[locale]);
  return (
    <div className="mx-auto max-w-xl space-y-6 rounded-3xl border border-ink-100 bg-white p-6 text-center shadow-card sm:p-10">
      {donation.isTest && <p className="rounded-lg bg-accent-500/10 px-3 py-2 text-sm font-semibold text-accent-700">{t.status.testNotice}</p>}
      <StatusBody donation={donation} token={token} t={t} amount={amount} />
      <p className="text-sm text-ink-500">
        {t.status.reference}: <strong className="font-mono text-ink-900">{donation.reference}</strong>
      </p>
    </div>
  );
}

function StatusBody({ donation, token, t, amount }: Omit<Props, "locale"> & { amount: string }) {
  if (donation.status === "succeeded") {
    return (
      <>
        <Headline icon={CheckCircle2} tone="text-brand-600" title={t.status.succeededTitle} text={fill(t.status.succeededText, { amount })} />
        <ButtonLink href={`/donate/receipt/${donation.reference}?t=${token}`} variant="outline"><Receipt className="size-4" aria-hidden /> {t.status.viewReceipt}</ButtonLink>
      </>
    );
  }
  if (donation.status !== "pending") {
    return (
      <>
        <Headline icon={TriangleAlert} tone="text-danger" title={t.status.failedTitle} text={t.status.failedText} />
        <ButtonLink href="/donate#give" variant="donate">{t.status.tryAgain}</ButtonLink>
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
    </>
  );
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
