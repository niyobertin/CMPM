import { formatUsd } from "@cmp/shared/donations/config";
import { dataSource } from "../../data-source";
import { Donation, Sponsorship, StripeEvent } from "../../entities";
import { notifySponsor } from "../notifications/sponsor";
import { notifyStaff } from "../notifications/staff";
import { renderEmail } from "../notifications/templates";
import { changeDonationStatus } from "./lifecycle";
import { stripeApi, type StripeConfig } from "./providers/stripe";
import { newReference } from "./tokens";

/** The parts of a Stripe event we read. Stripe sends more; nothing else is trusted or stored. */
export type StripeWebhookEvent = { id?: string; type?: string; data?: { object?: Record<string, unknown> } };

type Invoice = {
  id: string;
  status?: string;
  billing_reason?: string;
  amount_paid?: number;
  amount_due?: number;
  currency?: string;
  attempt_count?: number;
  next_payment_attempt?: number | null;
  period_end?: number;
  subscription?: string | { id?: string } | null;
  subscription_details?: { metadata?: Record<string, string> };
  parent?: { subscription_details?: { subscription?: string; metadata?: Record<string, string> } };
};

type Subscription = { id: string; status?: string; cancel_at_period_end?: boolean; current_period_end?: number; metadata?: Record<string, string> };

const donations = () => dataSource.getRepository(Donation);

/**
 * Records the event id and says whether to handle it. An event already handled is skipped (Stripe resends
 * on timeouts); one received but never finished (a crash) is handled again. Events without an id are always handled.
 */
export async function claimStripeEvent(event: StripeWebhookEvent): Promise<boolean> {
  if (!event.id) return true;
  const repository = dataSource.getRepository(StripeEvent);
  await repository.createQueryBuilder().insert().values({ id: event.id, type: event.type ?? "unknown" }).orIgnore().execute();
  const row = await repository.findOneBy({ id: event.id });
  return !row?.processedAt;
}

export async function finishStripeEvent(event: StripeWebhookEvent): Promise<void> {
  if (event.id) await dataSource.getRepository(StripeEvent).update(event.id, { processedAt: new Date() });
}

const subscriptionIdOf = (invoice: Invoice): string | null => {
  const direct = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
  return direct ?? invoice.parent?.subscription_details?.subscription ?? null;
};

/** The first gift of a subscription: the donation the donor made at Checkout. Renewals are created from it. */
async function parentDonation(config: StripeConfig, subscriptionId: string, metadata?: Record<string, string>): Promise<Donation | null> {
  const known = await donations().findOne({ where: { provider: "stripe", subscriptionId }, order: { createdAt: "ASC" } });
  if (known) return known;
  const reference = metadata?.reference ?? (await stripeApi<Subscription>(config, `/subscriptions/${encodeURIComponent(subscriptionId)}`).catch(() => null))?.metadata?.reference;
  const parent = reference ? await donations().findOneBy({ reference, provider: "stripe" }) : null;
  if (parent && !parent.subscriptionId) await donations().update(parent.id, { subscriptionId });
  return parent;
}

/** One donation row per Stripe invoice (unique on provider + invoice id), so a repeated event never doubles a payment. */
async function donationForInvoice(parent: Donation, invoice: Invoice): Promise<Donation> {
  const existing = await donations().findOneBy({ provider: "stripe", providerReference: invoice.id });
  if (existing) return existing;
  await donations().createQueryBuilder().insert().values({
    reference: newReference("CMP"), donorId: parent.donorId, amountMinor: invoice.amount_paid || invoice.amount_due || parent.amountMinor,
    currency: (invoice.currency ?? parent.currency).toUpperCase(), purpose: parent.purpose, campaignSlug: parent.campaignSlug, studentId: parent.studentId,
    sponsorshipId: parent.sponsorshipId, frequency: "monthly", anonymous: parent.anonymous, method: "card", status: "pending", provider: "stripe",
    providerReference: invoice.id, subscriptionId: parent.subscriptionId, locale: parent.locale, isTest: parent.isTest,
  }).orIgnore().execute();
  return donations().findOneByOrFail({ provider: "stripe", providerReference: invoice.id });
}

async function verifiedInvoice(config: StripeConfig, id: string): Promise<Invoice | null> {
  return stripeApi<Invoice>(config, `/invoices/${encodeURIComponent(id)}`).catch(() => null);
}

/** invoice.paid: the first invoice confirms the Checkout gift; every later one is a new renewal payment. */
async function onInvoicePaid(config: StripeConfig, invoice: Invoice): Promise<void> {
  const verified = await verifiedInvoice(config, invoice.id);
  if (verified?.status !== "paid" || !(verified.amount_paid ?? 0)) return;
  const subscriptionId = subscriptionIdOf(invoice) ?? subscriptionIdOf(verified);
  const parent = subscriptionId ? await parentDonation(config, subscriptionId, invoice.subscription_details?.metadata ?? invoice.parent?.subscription_details?.metadata) : null;
  if (!parent) return console.warn(`Stripe invoice ${invoice.id} paid, but no matching gift was found`);
  if ((invoice.billing_reason ?? verified.billing_reason) === "subscription_create") {
    await changeDonationStatus(parent.id, { status: "succeeded", source: "callback", note: "First subscription invoice paid (Stripe)" });
    return;
  }
  const renewal = await donationForInvoice(parent, verified);
  await changeDonationStatus(renewal.id, { status: "succeeded", source: "callback", note: "Subscription renewal paid (Stripe)" });
}

/**
 * invoice.payment_failed: a failed renewal is recorded and announced once per invoice. The sponsorship is NOT
 * cancelled: Stripe retries the charge, and a later invoice.paid moves the same record to succeeded.
 */
async function onInvoiceFailed(config: StripeConfig, invoice: Invoice): Promise<void> {
  if (invoice.billing_reason === "subscription_create") return; // the donor is still at Checkout and can try another card
  const subscriptionId = subscriptionIdOf(invoice);
  const parent = subscriptionId ? await parentDonation(config, subscriptionId, invoice.subscription_details?.metadata ?? invoice.parent?.subscription_details?.metadata) : null;
  if (!parent) return;
  const renewal = await donationForInvoice(parent, invoice);
  await changeDonationStatus(renewal.id, { status: "failed", source: "provider", note: `Renewal payment failed (Stripe attempt ${invoice.attempt_count ?? 1})` });
}

const dateFor = (seconds: number | null | undefined, locale: string) =>
  new Intl.DateTimeFormat(["en", "fr", "sw"].includes(locale) ? locale : "en", { dateStyle: "long", timeZone: "Africa/Kigali" }).format(new Date((seconds ?? Date.now() / 1000) * 1000));

/** invoice.upcoming: a heads-up to the sponsor, once per renewal date. */
async function onInvoiceUpcoming(config: StripeConfig, invoice: Invoice): Promise<void> {
  const subscriptionId = subscriptionIdOf(invoice);
  const parent = subscriptionId ? await parentDonation(config, subscriptionId, invoice.subscription_details?.metadata ?? invoice.parent?.subscription_details?.metadata) : null;
  const donor = parent ? await dataSource.getRepository(Donation).findOne({ where: { id: parent.id }, relations: { donor: true } }).then((row) => row?.donor) : null;
  if (!parent || !donor?.email) return;
  const when = invoice.next_payment_attempt ?? invoice.period_end;
  const vars = { name: donor.name, amount: formatUsd(invoice.amount_due ?? parent.amountMinor, (invoice.currency ?? parent.currency).toUpperCase()), date: dateFor(when, parent.locale) };
  await notifySponsor({
    event: "sponsor.renewal-upcoming", email: donor.email, title: `${vars.amount} · ${vars.date}`, body: "", link: "/sponsor/my",
    dedupeKey: `renewal:${subscriptionId}:${new Date((when ?? 0) * 1000).toISOString().slice(0, 10)}`,
    mail: await renderEmail("sponsor.renewal-upcoming", parent.locale, vars),
  });
}

async function onSubscriptionChange(config: StripeConfig, subscription: Subscription, deleted: boolean): Promise<void> {
  const parent = await parentDonation(config, subscription.id, subscription.metadata);
  if (!parent?.sponsorshipId) return;
  const link = `/admin/sponsorships/${parent.sponsorshipId}`;
  if (deleted) {
    const ended = await dataSource.getRepository(Sponsorship).update({ id: parent.sponsorshipId, status: "active" }, { status: "cancelled", nextPaymentAt: null });
    if ((ended.affected ?? 0) > 0) await notifyStaff({ event: "sponsorship.cancelled", title: "A recurring sponsorship ended in Stripe", body: parent.reference, link, dedupeKey: `sub-ended:${subscription.id}` });
    return;
  }
  if (subscription.status === "past_due" || subscription.status === "unpaid") {
    await notifyStaff({ event: "sponsorship.past-due", title: "A sponsorship payment is overdue", body: `${parent.reference} · Stripe is retrying; the sponsorship stays active`, link, dedupeKey: `sub-past-due:${subscription.id}:${subscription.current_period_end ?? ""}` });
  }
  if (subscription.cancel_at_period_end) {
    await notifyStaff({ event: "sponsorship.cancelled", title: "A recurring sponsorship will end at period end", body: parent.reference, link, dedupeKey: `sub-cancel-scheduled:${subscription.id}` });
  }
}

/** Handles one verified Stripe event. Throws on a real failure so the route answers 500 and Stripe retries. */
export async function handleSubscriptionEvent(config: StripeConfig, event: StripeWebhookEvent): Promise<void> {
  const object = event.data?.object;
  if (!object) return;
  switch (event.type) {
    case "invoice.paid":
    case "invoice.payment_succeeded":
      return onInvoicePaid(config, object as unknown as Invoice);
    case "invoice.payment_failed":
      return onInvoiceFailed(config, object as unknown as Invoice);
    case "invoice.upcoming":
      return onInvoiceUpcoming(config, object as unknown as Invoice);
    case "customer.subscription.updated":
      return onSubscriptionChange(config, object as unknown as Subscription, false);
    case "customer.subscription.deleted":
      return onSubscriptionChange(config, object as unknown as Subscription, true);
  }
}

/** Remembers the subscription a Checkout session created, so later invoices find their gift. */
export async function linkSubscription(sessionId: string, subscriptionId: unknown): Promise<void> {
  if (typeof subscriptionId !== "string") return;
  await donations().createQueryBuilder().update().set({ subscriptionId }).where(`provider = 'stripe' AND provider_reference = :sessionId AND subscription_id IS NULL`, { sessionId }).execute();
}
