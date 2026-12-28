import { donationSchema } from "@cmp/shared/donations/validation";
import { isLocale } from "@cmp/shared/locales";
import { Router } from "express";
import { In } from "typeorm";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requireInternalKey, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Donation, Student } from "../../entities";
import { toCsv } from "@cmp/shared/csv";
import { HttpError, isUuid, notFound, param, parse } from "../../lib/http";
import { campaignTotals } from "../reports/reports.routes";
import { alreadySupports } from "../sponsorship/supporters";
import { studentsWithFunding } from "../sponsorship/students.service";
import { reviewDonation, reviewSchema } from "./review";
import { canMove, changeDonationStatus } from "./lifecycle";
import { donationDetail, refundDonation, resendReceipt, verifyPayment } from "./donation-admin";
import { claimStripeEvent, finishStripeEvent, handleSubscriptionEvent, linkSubscription, type StripeWebhookEvent } from "./stripe-webhook";
import { enabledMethods, getProvider, momoCountryMethods } from "./providers";
import { paypackConfigFromEnv, verifyPaypackSignature } from "./providers/paypack";
import { openCheckoutUrl, stripeConfigFromEnv, verifyStripeSignature } from "./providers/stripe";
import { createDonation, donorView, findByReference, refreshDonation, startPayment } from "./service";
import { signReference, verifyReference } from "./tokens";
import { allDonations, donationFilters, donationPage, listDonations, summarizeDonations } from "./queries";
import { rateLimit } from "../../lib/rate-limit";

export const publicDonationRoutes = Router();

publicDonationRoutes.get("/donations/methods", (_request, response) => {
  response.json(enabledMethods());
});

/** Public: which mobile money networks work in which country right now, for the payment form's country list. */
publicDonationRoutes.get("/donations/momo-countries", (_request, response) => {
  response.json(momoCountryMethods());
});

/** Public: confirmed amount raised per campaign (totals only, never donors), for the progress bars on the Donate page. */
publicDonationRoutes.get("/donations/campaign-totals", async (_request, response) => {
  const rows = await campaignTotals();
  response.json(rows.map(({ key, currency, total }) => ({ slug: key, currency, totalMinor: Number(total) })));
});

const extrasSchema = z.object({ locale: z.string().transform((v) => (isLocale(v) ? v : "en")), studentId: z.uuid().optional(), returnTo: z.string().max(300).optional() });

/** Gifts for one child are only accepted while their page is public (consent given, published). */
async function requireSponsorableStudent(id: string, email: string | null): Promise<void> {
  const closed = () => new HttpError(400, "This child's page is not open for gifts.", { studentId: "unavailable" });
  const student = await dataSource.getRepository(Student).findOneBy({ id, published: true, consent: true });
  if (!student) throw closed();
  const [{ funding }] = await studentsWithFunding([student]);
  // A fully sponsored child takes no new sponsor, but those already supporting them keep giving.
  if (!funding.available && !(email && (await alreadySupports(email, id)))) throw closed();
}

/** Creates the donation, starts the payment and returns the signed link to its status page. */
publicDonationRoutes.post("/donations", requireInternalKey, rateLimit({ name: "donations", max: 10, windowMinutes: 10 }), async (request, response) => {
  const input = parse(donationSchema, request.body);
  const extras = parse(extrasSchema, request.body);
  if (extras.studentId) await requireSponsorableStudent(extras.studentId, input.email);
  const provider = getProvider(input.method, input.country);
  if (!provider) throw new HttpError(400, "This payment method isn't available yet.", { method: "unavailable" });

  const donation = await createDonation(input, extras, provider);
  const next = await startPayment(donation, provider, extras.returnTo);
  response.status(201).json({ reference: donation.reference, token: signReference(donation.reference), next });
});

/** The donor's status page polls this; it re-checks pending payments with the provider. */
publicDonationRoutes.get("/donations/:reference", async (request, response) => {
  const reference = param(request, "reference");
  if (!verifyReference(reference, String(request.query.t ?? ""))) throw notFound();
  const donation = await findByReference(reference);
  if (!donation) throw notFound();
  const fresh = await refreshDonation(donation);
  response.json({ ...donorView(fresh), checkoutUrl: await resumableCheckout(fresh) });
});

/**
 * The donor withdraws a mobile money request they no longer want to approve. The provider is asked one
 * last time first, so a payment approved a moment ago is never marked as cancelled. The gift is recorded
 * as failed (not cancelled) so a late confirmation from the provider could still be matched to it.
 */
publicDonationRoutes.post("/donations/:reference/cancel", rateLimit({ name: "donation-cancel", max: 10, windowMinutes: 10 }), async (request, response) => {
  const reference = param(request, "reference");
  if (!verifyReference(reference, String(request.query.t ?? ""))) throw notFound();
  const donation = await findByReference(reference);
  if (!donation) throw notFound();
  if (donation.method === "card") throw new HttpError(400, "Card payments are cancelled on the card page.");
  const fresh = await refreshDonation(donation);
  if (fresh.status === "pending") await changeDonationStatus(fresh.id, { status: "failed", source: "donor", note: "Cancelled by the donor" });
  const latest = (await findByReference(reference)) ?? fresh;
  response.json({ ...donorView(latest), checkoutUrl: null });
});

/** A card donor who left Stripe Checkout early can go back to it while the session is open. */
async function resumableCheckout(donation: Donation): Promise<string | null> {
  const stripe = stripeConfigFromEnv();
  if (!stripe || donation.provider !== "stripe" || donation.status !== "pending" || !donation.providerReference) return null;
  return openCheckoutUrl(stripe, donation.providerReference);
}

/** Checkout events that can change a gift's status; Stripe sends others too, which we ignore. */
const stripeEvents = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed", "checkout.session.expired"]);

/**
 * Stripe webhook. The signature is checked on the raw body; then the session's status is fetched
 * from Stripe itself before anything changes (refreshDonation), so a forged body can't confirm a gift.
 */
publicDonationRoutes.post("/payments/stripe/webhook", async (request, response) => {
  const stripe = stripeConfigFromEnv();
  const raw = (request as typeof request & { rawBody?: Buffer }).rawBody ?? Buffer.from("");
  if (!stripe?.webhookSecret || !verifyStripeSignature(raw, request.get("stripe-signature"), stripe.webhookSecret)) {
    response.status(400).json({ error: "Invalid signature" });
    return;
  }
  const event = request.body as StripeWebhookEvent;
  if (!(await claimStripeEvent(event))) {
    response.status(200).json({ received: true, duplicate: true });
    return;
  }
  try {
    await handleStripeEvent(stripe, event);
  } catch (error) {
    console.error(`Stripe event ${event.id ?? event.type} failed`, error);
    response.status(500).json({ error: "Event not processed" }); // Stripe retries with backoff
    return;
  }
  await finishStripeEvent(event);
  response.status(200).json({ received: true });
});

/** Checkout events change the gift they belong to; invoice and subscription events keep recurring gifts in step. */
async function handleStripeEvent(stripe: NonNullable<ReturnType<typeof stripeConfigFromEnv>>, event: StripeWebhookEvent): Promise<void> {
  const eventType = event.type ?? "";
  const object = event.data?.object as { id?: string; subscription?: unknown } | undefined;
  if (!stripeEvents.has(eventType)) return handleSubscriptionEvent(stripe, event);
  const sessionId = object?.id;
  if (!sessionId) return;
  await linkSubscription(sessionId, object?.subscription);
  const donation = await dataSource.getRepository(Donation).findOne({ where: { provider: "stripe", providerReference: sessionId }, relations: { donor: true } });
  if (donation) await refreshDonation(donation, "callback", eventType);
}

/** Paypack checks the URL with HEAD before sending webhooks. */
publicDonationRoutes.head("/payments/paypack/webhook", (_request, response) => {
  response.status(200).end();
});

/**
 * Paypack webhook (transaction:processed). The signature is verified on the raw body; then the
 * status is confirmed with Paypack itself before anything changes (refreshDonation).
 */
publicDonationRoutes.post("/payments/paypack/webhook", async (request, response) => {
  const config = paypackConfigFromEnv();
  const raw = (request as typeof request & { rawBody?: Buffer }).rawBody ?? Buffer.from("");
  if (!config || !verifyPaypackSignature(raw, request.get("x-paypack-signature"), config.webhookSecret)) {
    response.status(401).json({ error: "Invalid signature" });
    return;
  }
  const ref = String(request.body?.data?.ref ?? "");
  const donation = ref ? await dataSource.getRepository(Donation).findOne({ where: { provider: "paypack", providerReference: ref }, relations: { donor: true } }) : null;
  if (donation) await refreshDonation(donation, "callback");
  response.status(200).json({ received: true });
});

/** Provider callbacks: we only use them as a hint and confirm the real status with the provider. */
publicDonationRoutes.all("/payments/:provider/callback", async (request, response) => {
  const reference = String(request.body?.externalId ?? request.body?.transaction?.id ?? request.body?.referenceId ?? request.query.reference ?? "");
  const donation = reference
    ? await dataSource.getRepository(Donation).findOne({ where: [{ reference }, { providerReference: reference }], relations: { donor: true } })
    : null;
  if (donation) await refreshDonation(donation, "callback");
  response.status(200).json({ received: true });
});

// ---------- Staff ----------

export const adminDonationRoutes = Router();
const read = requirePermission("donations:read");
const write = requirePermission("donations:write");

/** Each row also carries the child it pays for, read fresh so names and photos are never stale. */
async function withChildren(rows: Donation[]) {
  const ids = [...new Set(rows.map((row) => row.studentId).filter((id): id is string => Boolean(id)))];
  const students = ids.length ? await dataSource.getRepository(Student).findBy({ id: In(ids) }) : [];
  const byId = new Map(students.map((s) => [s.id, { id: s.id, fullName: s.fullName, photoUrl: s.photoUrl }]));
  return rows.map((row) => ({ ...row, student: (row.studentId && byId.get(row.studentId)) || null }));
}

/** One page of donations (?page=, ?pageSize=, ?sort=oldest) with the same filters as the summary. */
adminDonationRoutes.get("/donations", read, async (request, response) => {
  response.json(await withChildren(await listDonations(donationFilters(request.query), donationPage(request.query))));
});

/** Totals over every donation matching the filters, whatever page is shown. */
adminDonationRoutes.get("/donations/summary", read, async (request, response) => {
  response.json(await summarizeDonations(donationFilters(request.query)));
});

adminDonationRoutes.get("/donations.csv", read, async (request, response) => {
  const user = currentUser(request);
  const rows = await allDonations(donationFilters(request.query));
  await audit({ userId: user.id, action: "export", entity: "donation", summary: `Exported ${rows.length} donations` });
  const header = ["reference", "date", "status", "amount", "currency", "method", "purpose", "campaign", "frequency", "donor", "organization", "email", "anonymous", "receipt", "test"];
  const lines = rows.map((d) => [d.reference, d.createdAt.toISOString(), d.status, d.amountMinor / (d.currency === "RWF" ? 1 : 100), d.currency, d.method, d.purpose, d.campaignSlug, d.frequency, d.donor?.name, d.donor?.organization, d.donor?.email, d.anonymous, d.receiptNumber, d.isTest]);
  response.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-donations.csv"' }).send(toCsv([header, ...lines]));
});

adminDonationRoutes.get("/donations/:id", read, async (request, response) => {
  const id = param(request, "id");
  const donation = isUuid(id) ? await dataSource.getRepository(Donation).findOne({ where: { id }, relations: { donor: true } }) : null;
  if (!donation) throw notFound();
  response.json(await donationDetail(donation));
});

async function loadDonation(request: Parameters<typeof param>[0]): Promise<Donation> {
  const id = param(request, "id");
  const donation = isUuid(id) ? await dataSource.getRepository(Donation).findOneBy({ id }) : null;
  if (!donation) throw notFound();
  return donation;
}

/** Sends the donor their receipt again (email, and SMS when a phone is known). */
adminDonationRoutes.post("/donations/:id/resend-receipt", write, async (request, response) => {
  const donation = await loadDonation(request);
  const queued = await resendReceipt(donation);
  await audit({ userId: currentUser(request).id, action: "update", entity: "donation", entityId: donation.id, summary: `Resent the receipt for ${donation.reference} (${queued} message${queued > 1 ? "s" : ""})` });
  response.json({ queued });
});

/** Asks the payment provider what really happened and records it (a missed confirmation is picked up here). */
adminDonationRoutes.post("/donations/:id/verify", write, async (request, response) => {
  const donation = await loadDonation(request);
  const { before, after } = await verifyPayment(donation);
  await audit({ userId: currentUser(request).id, action: before === after ? "update" : "confirm", entity: "donation", entityId: donation.id, summary: `Checked ${donation.reference} with the payment provider: ${before === after ? `still ${after}` : `${before} → ${after}`}` });
  response.json({ before, after });
});

/** Full refund of a card payment through Stripe. Needs a written reason; recorded in the history and the audit log. */
adminDonationRoutes.post("/donations/:id/refund", write, async (request, response) => {
  const user = currentUser(request);
  const { note } = parse(z.object({ note: z.string().trim().min(3, "Explain the refund (for the audit trail).").max(500) }), request.body);
  const donation = await loadDonation(request);
  const refundId = await refundDonation(donation, user.id, note);
  await audit({ userId: user.id, action: "reverse", entity: "donation", entityId: donation.id, summary: `Refunded ${donation.reference} in Stripe (${refundId}): ${note}` });
  response.json({ refundId });
});

/** Staff approve or reject a pending payment. Repeating the same decision changes nothing. */
adminDonationRoutes.post("/donations/:id/review", write, async (request, response) => {
  const user = currentUser(request);
  const donation = await loadDonation(request);
  response.json(await reviewDonation(donation, parse(reviewSchema, request.body), user.id));
});

const manualSchema = z.object({
  status: z.enum(["succeeded", "failed", "cancelled", "reversed"]),
  note: z.string().trim().min(3, "Explain the change (for the audit trail).").max(500),
  providerReference: z.string().trim().max(120).optional(),
});

/** Finance records refunds, failures or a confirmation the provider couldn't report. */
adminDonationRoutes.post("/donations/:id/status", write, async (request, response) => {
  const user = currentUser(request);
  const id = param(request, "id");
  const change = parse(manualSchema, request.body);
  const donation = isUuid(id) ? await dataSource.getRepository(Donation).findOneBy({ id }) : null;
  if (!donation) throw notFound();
  if (!canMove(donation.status, change.status)) throw new HttpError(400, `A ${donation.status} donation can't become ${change.status}.`);

  await changeDonationStatus(id, { ...change, source: "staff", userId: user.id, providerReference: change.providerReference || undefined });
  await audit({ userId: user.id, action: change.status === "reversed" ? "reverse" : "confirm", entity: "donation", entityId: id, summary: `Marked ${donation.reference} as ${change.status}: ${change.note}` });
  response.status(204).end();
});
