import { formatUsd } from "@cmp/shared/donations/config";
import { config } from "../../config";
import { dataSource } from "../../data-source";
import { Donation } from "../../entities";
import { button, escape, layout, staffAlertEmail } from "../email/templates";
import { notifySponsor } from "../notifications/sponsor";
import { notifyStaff } from "../notifications/staff";
import { renderEmail, renderSms } from "../notifications/templates";
import type { StatusChange } from "./lifecycle";

const withDonor = (id: string) => dataSource.getRepository(Donation).findOne({ where: { id }, relations: { donor: true } });

const testPrefix = (donation: Donation) => (donation.isTest ? "[Test] " : "");

/** True for a Stripe renewal: a monthly card gift that belongs to a subscription (not the first payment). */
const isRenewal = (donation: Donation) => Boolean(donation.subscriptionId) && donation.frequency === "monthly";

/** Finance and admins hear about every confirmed payment (bell + email), so none goes unnoticed. */
export async function alertStaffOfPayment(donationId: string): Promise<void> {
  const donation = await withDonor(donationId);
  if (!donation) return;
  const who = donation.donor?.name || "A donor";
  const amount = formatUsd(donation.amountMinor, donation.currency);
  const monthly = donation.frequency === "monthly" ? " (monthly)" : "";
  const link = `/admin/donations/${donation.id}`;
  await notifyStaff({
    event: "payment.received",
    title: `${testPrefix(donation)}New payment: ${amount}${monthly} from ${who}`,
    body: `${donation.method} · ${donation.purpose} · ${donation.reference}`.slice(0, 140),
    link,
    email: (user) => paymentEmail({ staffName: user.name, who, amount: amount + monthly, reference: donation.reference, url: `${config.siteUrl}${link}` }),
  });
}

type PaymentEmail = { staffName: string; who: string; amount: string; reference: string; url: string };

function paymentEmail(e: PaymentEmail): { subject: string; html: string; text: string } {
  const html = layout(
    `<p>Hello ${escape(e.staffName)},</p><p><strong>${escape(e.who)}</strong> just gave <strong>${escape(e.amount)}</strong> (${escape(e.reference)}). The payment is confirmed.</p>${button(e.url, "Open the payment")}`,
  );
  const text = `Hello ${e.staffName},\n\n${e.who} just gave ${e.amount} (${e.reference}). The payment is confirmed.\n\nOpen the payment: ${e.url}`;
  return { subject: `New payment: ${e.amount} from ${e.who}`, html, text };
}

/**
 * A failed payment concerns finance (and the sponsorship team for a child sponsorship). A plain abandoned
 * one-time mobile-money request is not worth an alert, so only recurring gifts, sponsorship payments and
 * failures the provider reported are raised. The sponsorship itself is never cancelled by one failure.
 */
export async function alertStaffOfFailure(donationId: string, source: StatusChange["source"]): Promise<void> {
  const donation = await withDonor(donationId);
  if (!donation) return;
  const noteworthy = Boolean(donation.sponsorshipId) || donation.frequency === "monthly" || source === "provider" || source === "callback";
  if (!noteworthy || source === "donor" || source === "staff") return;
  const who = donation.donor?.name || "A donor";
  const amount = formatUsd(donation.amountMinor, donation.currency);
  const link = `/admin/donations/${donation.id}`;
  await notifyStaff({
    event: isRenewal(donation) ? "payment.renewal-failed" : "payment.failed",
    title: `${testPrefix(donation)}Payment failed: ${amount} from ${who}`,
    body: `${donation.method} · ${donation.purpose} · ${donation.reference}`.slice(0, 140),
    link,
    dedupeKey: `payment.failed:${donation.id}`,
    email: (user) => failureEmail(user.name, who, amount, donation.reference, `${config.siteUrl}${link}`),
  });
  if (donation.sponsorshipId) {
    await notifyStaff({ event: "sponsorship.past-due", title: `${testPrefix(donation)}Sponsorship payment overdue: ${who}`, body: `${amount} · ${donation.reference} · the sponsorship stays active`, link: `/admin/sponsorships/${donation.sponsorshipId}`, dedupeKey: `sponsorship.past-due:${donation.id}` });
  }
}

function failureEmail(staffName: string, who: string, amount: string, reference: string, url: string): { subject: string; html: string; text: string } {
  const html = layout(`<p>Hello ${escape(staffName)},</p><p>A payment of <strong>${escape(amount)}</strong> from <strong>${escape(who)}</strong> (${escape(reference)}) failed.</p>${button(url, "Open the payment")}`);
  return { subject: `Payment failed: ${amount} from ${who}`, html, text: `Hello ${staffName},\n\nA payment of ${amount} from ${who} (${reference}) failed.\n\nOpen the payment: ${url}` };
}

/** A payment that was confirmed and later reversed (a refund or chargeback recorded by finance or Stripe). */
export async function alertStaffOfReversal(donationId: string): Promise<void> {
  const donation = await withDonor(donationId);
  if (!donation) return;
  const amount = formatUsd(donation.amountMinor, donation.currency);
  await notifyStaff({ event: "payment.reversed", title: `${testPrefix(donation)}Payment reversed: ${amount} from ${donation.donor?.name || "a donor"}`, body: `${donation.method} · ${donation.reference}`, link: `/admin/donations/${donation.id}`, dedupeKey: `payment.reversed:${donation.id}` });
}

/** The first confirmed payment of a sponsorship agreement means a child has a new sponsor. */
export async function alertStaffOfNewSponsorship(donationId: string): Promise<void> {
  const donation = await withDonor(donationId);
  if (!donation?.sponsorshipId) return;
  const confirmed = await dataSource.getRepository(Donation).countBy({ sponsorshipId: donation.sponsorshipId, status: "succeeded" });
  if (confirmed !== 1) return;
  const who = donation.donor?.name || "a sponsor";
  const amount = formatUsd(donation.amountMinor, donation.currency);
  const link = `/admin/sponsorships/${donation.sponsorshipId}`;
  await notifyStaff({
    event: "sponsorship.started",
    title: `${testPrefix(donation)}New sponsorship: ${who}`,
    body: `${amount} · ${donation.reference}`,
    link,
    dedupeKey: `sponsorship.started:${donation.sponsorshipId}`,
    email: (user) => staffAlertEmail({ staffName: user.name, headline: `${testPrefix(donation)}New child sponsorship from ${who}`, details: [["Sponsor", who], ["First payment", amount], ["Reference", donation.reference]], url: `${config.siteUrl}${link}`, cta: "Open the sponsorship" }),
  });
}

const portalUrl = (locale: string) => `${config.siteUrl}/${locale}/sponsor/my`;

const accountLine = { en: "Payment received", fr: "Paiement reçu", sw: "Malipo yamepokelewa", rw: "Ubwishyu bwakiriwe" } as const;
const failedLine = { en: "Payment could not be processed", fr: "Paiement non abouti", sw: "Malipo hayakukamilika", rw: "Ubwishyu ntibwashobotse" } as const;
const pick = <T extends Record<string, string>>(lines: T, locale: string): string => (lines as Record<string, string>)[locale] ?? lines.en;

/** The donor/sponsor sees their own confirmed payment in their bell (the receipt email is already queued separately). */
export async function notifySponsorOfPayment(donationId: string): Promise<void> {
  const donation = await withDonor(donationId);
  const email = donation?.donor?.email;
  if (!donation || !email) return;
  const amount = formatUsd(donation.amountMinor, donation.currency);
  await notifySponsor({ event: "sponsor.payment-received", email, title: pick(accountLine, donation.locale), body: `${amount} · ${donation.reference}`, link: "/sponsor/my?tab=payments", dedupeKey: `sponsor-payment:${donation.id}` });
}

/** The rejection is in the sponsor's bell; the email with the reason is queued with the decision itself. */
export async function notifySponsorOfRejection(donationId: string): Promise<void> {
  const donation = await withDonor(donationId);
  const email = donation?.donor?.email;
  if (!donation || !email) return;
  await notifySponsor({ event: "sponsor.payment-failed", email, title: pick(failedLine, donation.locale), body: `${formatUsd(donation.amountMinor, donation.currency)} · ${donation.reference} · ${donation.rejectionReason ?? ""}`.slice(0, 200), link: "/sponsor/my?tab=payments", dedupeKey: `sponsor-payment-rejected:${donation.id}` });
}

/** A sponsorship payment is waiting: finance and admins can review it. */
export async function alertStaffOfSubmission(donationId: string): Promise<void> {
  const donation = await withDonor(donationId);
  if (!donation) return;
  const who = donation.donor?.name || "A sponsor";
  const amount = formatUsd(donation.amountMinor, donation.currency);
  const link = `/admin/donations/${donation.id}`;
  await notifyStaff({
    event: "payment.submitted",
    title: `${testPrefix(donation)}Sponsorship payment waiting: ${amount} from ${who}`,
    body: `${donation.method} · ${donation.reference}`,
    link,
    dedupeKey: `payment.submitted:${donation.id}`,
    email: (user) => staffAlertEmail({ staffName: user.name, headline: `${testPrefix(donation)}Sponsorship payment waiting from ${who}`, details: [["Sponsor", who], ["Amount", amount], ["Status", "Pending"], ["Reference", donation.reference]], url: `${config.siteUrl}${link}`, cta: "Review the payment" }),
  });
}

/** Tells the sponsor (bell, email, and SMS when they gave a phone) that a payment did not go through, and that they stay sponsored. */
export async function notifySponsorOfFailure(donationId: string, source: StatusChange["source"]): Promise<void> {
  const donation = await withDonor(donationId);
  const email = donation?.donor?.email;
  if (!donation || !email || source === "donor" || source === "staff") return;
  if (!donation.sponsorshipId && donation.frequency !== "monthly") return;
  const vars = { name: donation.donor.name, amount: formatUsd(donation.amountMinor, donation.currency), reference: donation.reference, link: portalUrl(donation.locale) };
  await notifySponsor({
    event: "sponsor.payment-failed",
    email,
    title: pick(failedLine, donation.locale),
    body: `${vars.amount} · ${donation.reference}`,
    link: "/sponsor/my?tab=payments",
    dedupeKey: `sponsor-payment-failed:${donation.id}`,
    mail: await renderEmail("sponsor.payment-failed", donation.locale, vars),
    sms: donation.payerPhone ? { phone: donation.payerPhone, text: renderSms("sponsor.payment-failed", donation.locale, vars) } : undefined,
  });
}

/** Re-sends alerts for confirmed payments whose alert never reached anyone (a crash between confirming and alerting). Idempotent. */
export async function reconcilePaymentAlerts(now = new Date()): Promise<number> {
  const since = new Date(now.getTime() - 24 * 3_600_000);
  const missing = await dataSource.query(
    `SELECT d.id FROM donations d
     WHERE d.status = 'succeeded' AND d.confirmed_at BETWEEN $1 AND $2
       AND NOT EXISTS (SELECT 1 FROM staff_notifications s WHERE s.kind = 'payment.received' AND s.link = '/admin/donations/' || d.id::text)
     LIMIT 50`,
    [since, new Date(now.getTime() - 2 * 60_000)],
  ) as Array<{ id: string }>;
  for (const { id } of missing) await alertStaffOfPayment(id);
  return missing.length;
}
