import "./setup";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation, Notification, Sponsorship, StaffNotification, Student, StripeEvent } from "../src/entities";
import { apiBase, call, INTERNAL, staff, startApi, stopApi, validDonation } from "./helpers";

const SECRET = "whsec_sub_test";
process.env.STRIPE_SECRET_KEY = "sk_test_123";
process.env.STRIPE_WEBHOOK_SECRET = SECRET;

/** Fake Stripe: checkout sessions, invoices and subscriptions the tests set up. */
let sessionPaid = false;
let subscriptionReference = "";
const invoices = new Map<string, Record<string, unknown>>();
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  const url = String(input);
  if (!url.startsWith("https://api.stripe.com/v1")) return realFetch(input, init);
  const path = url.replace("https://api.stripe.com/v1", "");
  if (path.startsWith("/invoices/")) return Response.json(invoices.get(path.split("/")[2]) ?? { error: { message: "missing" } }, { status: invoices.has(path.split("/")[2]) ? 200 : 404 });
  if (path.startsWith("/subscriptions/")) return Response.json({ id: path.split("/")[2], metadata: { reference: subscriptionReference } });
  return Response.json({ id: "cs_sub_1", url: "https://checkout.stripe.com/c/pay/cs_sub_1", status: sessionPaid ? "complete" : "open", payment_status: sessionPaid ? "paid" : "unpaid" });
}) as typeof fetch;

const signed = (body: string) => {
  const t = Math.floor(Date.now() / 1000);
  return `t=${t},v1=${createHmac("sha256", SECRET).update(`${t}.${body}`).digest("hex")}`;
};
let eventCounter = 0;
async function send(type: string, object: Record<string, unknown>, id = `evt_${++eventCounter}`) {
  const body = JSON.stringify({ id, type, data: { object } });
  const response = await fetch(`${apiBase()}/payments/stripe/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": signed(body) }, body });
  return response.status;
}
function invoice(id: string, extra: Record<string, unknown> = {}) {
  const base = { id, status: "paid", billing_reason: "subscription_cycle", amount_paid: 3500, amount_due: 3500, currency: "usd", subscription: "sub_1", ...extra };
  invoices.set(id, base);
  return base;
}

let parent: Donation;
let sponsorshipId: string;
const donations = () => dataSource.getRepository(Donation);
const outbox = () => dataSource.getRepository(Notification);

before(async () => {
  await startApi();
  await staff("admin");
  await staff("finance");
  const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "35", method: "card", frequency: "monthly", locale: "en" } });
  assert.equal(created.status, 201);
  parent = await donations().findOneOrFail({ where: { reference: created.body.reference }, relations: { donor: true } });
  const student = await dataSource.getRepository(Student).save({ code: "subchild23", fullName: "Sub Child", consent: true, published: true });
  const sponsorship = await dataSource.getRepository(Sponsorship).save({ reference: "SP-SUB-1", donorId: parent.donorId, studentId: student.id, amountMinor: 3500, currency: "USD", frequency: "monthly", status: "active" });
  sponsorshipId = sponsorship.id;
  await donations().update(parent.id, { sponsorshipId, studentId: student.id });
  subscriptionReference = parent.reference;
});
after(stopApi);

describe("Stripe recurring sponsorship payments", () => {
  test("monthly Checkout carries the gift reference on the subscription", async () => {
    assert.equal((await send("checkout.session.completed", { id: "cs_sub_1", subscription: "sub_1" })), 200);
    assert.equal((await donations().findOneByOrFail({ id: parent.id })).subscriptionId, "sub_1", "the subscription is remembered");
  });

  test("the first invoice confirms the Checkout gift once (no extra donation)", async () => {
    sessionPaid = true;
    assert.equal(await send("invoice.paid", invoice("in_1", { billing_reason: "subscription_create" })), 200);
    assert.equal((await donations().findOneByOrFail({ id: parent.id })).status, "succeeded");
    assert.equal(await donations().countBy({ subscriptionId: "sub_1" }), 1);
  });

  test("a renewal creates one donation, one receipt and one staff alert, however often it is delivered", async () => {
    await dataSource.getRepository(StaffNotification).clear();
    const renewal = invoice("in_2");
    assert.equal(await send("invoice.paid", renewal, "evt_renew"), 200);
    assert.equal(await send("invoice.paid", renewal, "evt_renew"), 200, "the same event again");
    assert.equal(await send("invoice.paid", renewal, "evt_renew_other"), 200, "another event for the same invoice");
    assert.equal(await send("invoice.payment_succeeded", renewal), 200);
    const rows = await donations().findBy({ providerReference: "in_2" });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "succeeded");
    assert.equal(rows[0].amountMinor, 3500);
    assert.equal(rows[0].sponsorshipId, sponsorshipId);
    assert.equal(await outbox().countBy({ dedupeKey: `donation:${rows[0].id}:receipt:email` }), 1);
    assert.equal(await dataSource.getRepository(StaffNotification).countBy({ kind: "payment.received" }), 2, "admin and finance, once each");
    assert.equal((await dataSource.getRepository(StripeEvent).findOneByOrFail({ id: "evt_renew" })).type, "invoice.paid");
    const sponsorship = await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: sponsorshipId });
    assert.ok(sponsorship.lastPaymentAt);
  });

  test("a failed renewal is announced once, keeps the sponsorship active and is paid later on the same record", async () => {
    await dataSource.getRepository(StaffNotification).clear();
    await outbox().clear();
    const failed = invoice("in_3", { status: "open", attempt_count: 1 });
    assert.equal(await send("invoice.payment_failed", failed), 200);
    assert.equal(await send("invoice.payment_failed", { ...failed, attempt_count: 2 }), 200);
    const row = await donations().findOneByOrFail({ providerReference: "in_3" });
    assert.equal(row.status, "failed");
    assert.equal((await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: sponsorshipId })).status, "active", "one failed payment does not cancel");
    assert.equal(await dataSource.getRepository(StaffNotification).countBy({ kind: "payment.renewal-failed" }), 2);
    assert.equal(await dataSource.getRepository(StaffNotification).countBy({ kind: "sponsorship.past-due" }), 2);
    const sponsorMail = await outbox().findBy({ kind: "email", recipient: "donor@test.local" });
    assert.equal(sponsorMail.length, 1, "the sponsor is told once");
    assert.match(JSON.stringify(sponsorMail[0].payload), /did not go through/);

    invoice("in_3", { status: "paid" });
    assert.equal(await send("invoice.paid", { id: "in_3", subscription: "sub_1" }), 200);
    const recovered = await donations().findBy({ providerReference: "in_3" });
    assert.equal(recovered.length, 1);
    assert.equal(recovered[0].status, "succeeded");
  });

  test("an invoice paid before its Checkout event still finds its gift (out of order)", async () => {
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "20", method: "card", frequency: "monthly", email: "late@test.local" } });
    subscriptionReference = created.body.reference;
    invoice("in_9", { subscription: "sub_late", billing_reason: "subscription_create", amount_paid: 2000 });
    assert.equal(await send("invoice.paid", { id: "in_9", subscription: "sub_late", billing_reason: "subscription_create" }), 200);
    const gift = await donations().findOneByOrFail({ reference: created.body.reference });
    assert.equal(gift.status, "succeeded");
    assert.equal(gift.subscriptionId, "sub_late");
    subscriptionReference = parent.reference;
  });

  test("an unpaid or unknown invoice changes nothing", async () => {
    const before = await donations().count();
    invoice("in_open", { status: "open" });
    assert.equal(await send("invoice.paid", { id: "in_open", subscription: "sub_1" }), 200);
    assert.equal(await send("invoice.paid", { id: "in_missing", subscription: "sub_1" }), 200);
    assert.equal(await donations().count(), before);
  });

  test("an upcoming invoice reminds the sponsor once per renewal date", async () => {
    await outbox().clear();
    const next = Math.floor(Date.parse("2027-02-01T00:00:00Z") / 1000);
    const upcoming = { subscription: "sub_1", amount_due: 3500, currency: "usd", next_payment_attempt: next };
    assert.equal(await send("invoice.upcoming", upcoming), 200);
    assert.equal(await send("invoice.upcoming", upcoming), 200);
    const mail = await outbox().findBy({ recipient: "donor@test.local" });
    assert.equal(mail.length, 1);
    assert.match(JSON.stringify(mail[0].payload), /renews soon|Ikiratiro|rappel|Rappel/i);
  });

  test("subscription updates only warn; deletion ends the sponsorship", async () => {
    await dataSource.getRepository(StaffNotification).clear();
    assert.equal(await send("customer.subscription.updated", { id: "sub_1", status: "past_due", current_period_end: 1800000000 }), 200);
    assert.equal(await send("customer.subscription.updated", { id: "sub_1", status: "past_due", current_period_end: 1800000000 }), 200);
    assert.equal((await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: sponsorshipId })).status, "active");
    assert.equal(await dataSource.getRepository(StaffNotification).countBy({ kind: "sponsorship.past-due" }), 2);
    assert.equal(await send("customer.subscription.deleted", { id: "sub_1", status: "canceled" }), 200);
    assert.equal((await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: sponsorshipId })).status, "cancelled");
    assert.equal(await send("customer.subscription.updated", { id: "sub_1", status: "active" }), 200);
    assert.equal((await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: sponsorshipId })).status, "cancelled", "a late update does not revive it");
  });

  test("a forged signature is refused and nothing is recorded", async () => {
    const body = JSON.stringify({ id: "evt_forged", type: "invoice.paid", data: { object: invoice("in_forged") } });
    const response = await fetch(`${apiBase()}/payments/stripe/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": "t=1,v1=bad" }, body });
    assert.equal(response.status, 400);
    assert.equal(await dataSource.getRepository(StripeEvent).countBy({ id: "evt_forged" }), 0);
  });
});
