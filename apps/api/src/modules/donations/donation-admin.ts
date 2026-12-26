import { In } from "typeorm";
import { Donation, DonationEvent, Notification, StaffNotification, User } from "../../entities";
import { dataSource } from "../../data-source";
import { HttpError } from "../../lib/http";
import { changeDonationStatus } from "./lifecycle";
import { stripeConfigFromEnv, refundStripePayment, stripeDashboardUrl } from "./providers/stripe";
import { findByReference, refreshDonation } from "./service";
import { signReference } from "./tokens";
import type { DonationStatus } from "@cmp/shared/enums";

const donations = () => dataSource.getRepository(Donation);

export type StaffAlertSummary = { inApp: { sent: number; read: number }; email: Record<string, number> };

/** How the staff alert for this payment went: bell rows created (and read) and the status of each staff email. */
async function staffAlertSummary(donationId: string): Promise<StaffAlertSummary> {
  const link = `/admin/donations/${donationId}`;
  const bell = await dataSource.getRepository(StaffNotification).find({ where: { link, kind: "payment.received" } });
  const rows = (await dataSource.query(`SELECT status, count(*)::int AS n FROM notifications WHERE kind = 'staff-alert' AND dedupe_key LIKE $1 GROUP BY status`, [`payment.received:${link}:%`])) as Array<{ status: string; n: number }>;
  return { inApp: { sent: bell.length, read: bell.filter((row) => row.readAt).length }, email: Object.fromEntries(rows.map((row) => [row.status, row.n])) };
}

/** Everything the donation page shows: the gift, its history with who did what, delivery status and what staff may do. */
export async function donationDetail(donation: Donation) {
  const [events, notifications, staffAlert] = await Promise.all([
    dataSource.getRepository(DonationEvent).find({ where: { donationId: donation.id }, order: { createdAt: "ASC" } }),
    dataSource.getRepository(Notification).createQueryBuilder("n").where("n.dedupe_key LIKE :key", { key: `donation:${donation.id}:%` }).orderBy("n.createdAt", "ASC").getMany(),
    staffAlertSummary(donation.id),
  ]);
  const userIds = [...new Set([...events.map((event) => event.userId), donation.reviewedBy].filter((id): id is string => Boolean(id)))];
  const users = userIds.length ? await dataSource.getRepository(User).findBy({ id: In(userIds) }) : [];
  const names = new Map(users.map((user) => [user.id, user.name]));
  const stripe = donation.provider === "stripe" && donation.providerReference;
  return {
    ...donation,
    reviewedByName: donation.reviewedBy ? (names.get(donation.reviewedBy) ?? null) : null,
    events: events.map((event) => ({ ...event, userName: event.userId ? (names.get(event.userId) ?? null) : null })),
    notifications: notifications.map(({ id, channel, status, recipient, createdAt, sentAt, lastError, attempts }) => ({ id, channel, status, recipient, createdAt, sentAt, lastError, attempts })),
    staffAlert,
    receiptToken: signReference(donation.reference),
    providerUrl: stripe ? stripeDashboardUrl(donation.providerReference as string, donation.isTest) : null,
    canRefund: Boolean(stripe && donation.status === "succeeded" && stripeConfigFromEnv()),
  };
}

const RESEND_GAP_MS = 60_000;

/** Queues the donor's receipt again (email and, when a phone is known, SMS). At most one resend a minute. */
export async function resendReceipt(donation: Donation, now = new Date()): Promise<number> {
  if (donation.status !== "succeeded") throw new HttpError(400, "Only a confirmed donation has a receipt to send.");
  const loaded = await donations().findOne({ where: { id: donation.id }, relations: { donor: true } });
  const donor = loaded?.donor;
  const recent = await dataSource.getRepository(Notification).createQueryBuilder("n").where("n.dedupe_key LIKE :key AND n.created_at > :since", { key: `donation:${donation.id}:receipt:%:resend:%`, since: new Date(now.getTime() - RESEND_GAP_MS) }).getCount();
  if (recent > 0) throw new HttpError(429, "A receipt was just sent again. Please wait a minute.");
  const payload = { reference: donation.reference, amountMinor: donation.amountMinor, currency: donation.currency, locale: donation.locale, name: donor?.name ?? "", token: signReference(donation.reference) };
  const stamp = now.getTime();
  const messages = [
    donor?.email ? { channel: "email" as const, kind: "donation_receipt", dedupeKey: `donation:${donation.id}:receipt:email:resend:${stamp}`, recipient: donor.email, payload } : null,
    donation.payerPhone ? { channel: "sms" as const, kind: "donation_receipt", dedupeKey: `donation:${donation.id}:receipt:sms:resend:${stamp}`, recipient: donation.payerPhone, payload } : null,
  ].filter((message) => message !== null);
  if (messages.length === 0) throw new HttpError(400, "This donor has no email or phone number to send a receipt to.");
  await dataSource.createQueryBuilder().insert().into(Notification).values(messages as never).execute();
  return messages.length;
}

/** Asks the payment provider for the real status and records it. Returns the status before and after. */
export async function verifyPayment(donation: Donation): Promise<{ before: DonationStatus; after: DonationStatus }> {
  if (!donation.providerReference) throw new HttpError(400, "This donation has no provider reference to check.");
  const loaded = await findByReference(donation.reference);
  if (!loaded) throw new HttpError(404, "Not found");
  const checked = await refreshDonation(loaded, "callback");
  return { before: donation.status, after: checked.status };
}

/** Full refund of a card payment at Stripe, then the gift is recorded as reversed. Never runs twice for one gift. */
export async function refundDonation(donation: Donation, userId: string, note: string): Promise<string> {
  const stripe = stripeConfigFromEnv();
  if (donation.provider !== "stripe" || !donation.providerReference || !stripe) throw new HttpError(400, "Only card gifts can be refunded here. For other payments, refund with the provider and record it with “Change status”.");
  if (donation.status !== "succeeded") throw new HttpError(400, `A ${donation.status} donation can't be refunded.`);
  let refundId: string;
  try {
    refundId = await refundStripePayment(stripe, donation.providerReference, `cmp-refund-${donation.id}`, donation.reference);
  } catch (error) {
    console.error(`Refund failed for ${donation.reference}`, error);
    throw new HttpError(502, "Stripe could not refund this payment. Check it in the Stripe dashboard; nothing was changed here.");
  }
  await changeDonationStatus(donation.id, { status: "reversed", source: "staff", userId, note: `Refunded in Stripe (${refundId}): ${note}` });
  return refundId;
}
