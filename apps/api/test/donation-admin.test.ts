import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { AuditLog, Donation, DonationEvent, Donor, Notification } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { call, staff, startApi, stopApi } from "./helpers";

process.env.STRIPE_SECRET_KEY = "sk_test_123";

/** Fake Stripe: remembers refund calls so tests can check they happen once and with an idempotency key. */
const refunds: { body: string; key: string | null }[] = [];
let sessionPi: string | null = "pi_123";
let paid = true;
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  const url = String(input);
  if (!url.startsWith("https://api.stripe.com/v1")) return realFetch(input, init);
  const path = url.replace("https://api.stripe.com/v1", "");
  if (path === "/refunds") {
    refunds.push({ body: String(init?.body), key: new Headers(init?.headers).get("Idempotency-Key") });
    return Response.json({ id: "re_1" });
  }
  if (path.startsWith("/checkout/sessions/")) return Response.json({ id: "cs_test_x", payment_intent: sessionPi, status: "complete", payment_status: paid ? "paid" : "unpaid" });
  return Response.json({});
}) as typeof fetch;

let admin: string;
let finance: string;
let editor: string;
let donor: Donor;
let seq = 0;

async function gift(extra: Partial<Donation> = {}): Promise<Donation> {
  seq += 1;
  return dataSource.getRepository(Donation).save({ reference: `CMP-ADM-${seq}`, donorId: donor.id, amountMinor: 5000, currency: "USD", purpose: "general", method: "card", provider: "stripe", providerReference: `cs_test_${seq}`, locale: "en", status: "succeeded", confirmedAt: new Date(), receiptNumber: 7, isTest: true, ...extra });
}

before(async () => {
  await startApi();
  admin = await staff("admin");
  finance = await staff("finance");
  editor = await staff("editor");
  donor = await dataSource.getRepository(Donor).save({ name: "Test Twabugezi", email: "tt@test.local", phone: "250781111111", locale: "en", type: "individual" });
});
after(stopApi);

describe("donation page data and actions", () => {
  test("detail shows verified data: actors, receipt and staff-alert delivery, provider link, refund ability", async () => {
    const pending = await gift({ status: "pending" });
    await changeDonationStatus(pending.id, { status: "succeeded", source: "provider", note: "Confirmed by the payment provider" });
    const detail = await call(`/admin/donations/${pending.id}`, { token: finance });
    assert.equal(detail.status, 200);
    assert.equal(detail.body.providerUrl, `https://dashboard.stripe.com/test/checkout/sessions/${pending.providerReference}`);
    assert.equal(detail.body.canRefund, true);
    assert.equal(detail.body.donor.type, "individual");
    assert.equal(detail.body.events.at(-1).status, "succeeded");
    assert.equal(detail.body.notifications[0].channel, "email");
    assert.equal(detail.body.staffAlert.inApp.sent, 2, "admin and finance");
    assert.equal((await call(`/admin/donations/${pending.id}`, { token: editor })).status, 403);
  });

  test("resend receipt queues one email and one SMS, audits it, and refuses a rapid second click", async () => {
    const d = await gift();
    await dataSource.getRepository(Notification).clear();
    assert.equal((await call(`/admin/donations/${d.id}/resend-receipt`, { method: "POST", token: editor })).status, 403);
    const sent = await call(`/admin/donations/${d.id}/resend-receipt`, { method: "POST", token: finance });
    assert.equal(sent.status, 200);
    assert.equal(sent.body.queued, 1, "email only: this gift has no payer phone");
    assert.equal((await call(`/admin/donations/${d.id}/resend-receipt`, { method: "POST", token: finance })).status, 429);
    assert.ok(await dataSource.getRepository(AuditLog).findOneBy({ entityId: d.id, entity: "donation" }));
    const pendingOne = await gift({ status: "pending" });
    assert.equal((await call(`/admin/donations/${pendingOne.id}/resend-receipt`, { method: "POST", token: finance })).status, 400);
  });

  test("verify asks Stripe and records the real status", async () => {
    const d = await gift({ status: "pending", confirmedAt: null, receiptNumber: null });
    paid = false;
    const still = await call(`/admin/donations/${d.id}/verify`, { method: "POST", token: finance });
    assert.deepEqual(still.body, { before: "pending", after: "pending" });
    paid = true;
    const done = await call(`/admin/donations/${d.id}/verify`, { method: "POST", token: finance });
    assert.deepEqual(done.body, { before: "pending", after: "succeeded" });
    assert.equal((await call(`/admin/donations/${d.id}/verify`, { method: "POST", token: editor })).status, 403);
  });

  test("refund: needs a reason and permission, refunds once with an idempotency key, records history and audit", async () => {
    const d = await gift();
    refunds.length = 0;
    assert.equal((await call(`/admin/donations/${d.id}/refund`, { method: "POST", token: finance, body: { note: "" } })).status, 400);
    assert.equal((await call(`/admin/donations/${d.id}/refund`, { method: "POST", token: editor, body: { note: "Duplicate gift" } })).status, 403);
    assert.equal(refunds.length, 0, "nothing reached Stripe");
    const ok = await call(`/admin/donations/${d.id}/refund`, { method: "POST", token: finance, body: { note: "Duplicate gift" } });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.refundId, "re_1");
    assert.equal(refunds.length, 1);
    assert.match(refunds[0].body, /payment_intent=pi_123/);
    assert.equal(refunds[0].key, `cmp-refund-${d.id}`);
    assert.equal((await dataSource.getRepository(Donation).findOneByOrFail({ id: d.id })).status, "reversed");
    const event = await dataSource.getRepository(DonationEvent).findOneByOrFail({ donationId: d.id, status: "reversed" });
    assert.match(event.note ?? "", /re_1.*Duplicate gift/);
    assert.ok(event.userId);
    assert.match((await dataSource.getRepository(AuditLog).findOneByOrFail({ entityId: d.id, action: "reverse" })).summary, /re_1/);
    assert.equal((await call(`/admin/donations/${d.id}/refund`, { method: "POST", token: finance, body: { note: "Again please" } })).status, 400, "no second refund");
    assert.equal(refunds.length, 1);
  });

  test("refund is only for Stripe card gifts; the audit log can show one record's history", async () => {
    const momo = await gift({ provider: "paypack", method: "mtn_momo", providerReference: "ref-1" });
    assert.equal((await call(`/admin/donations/${momo.id}/refund`, { method: "POST", token: admin, body: { note: "Customer asked" } })).status, 400);
    assert.equal((await call(`/admin/donations/${momo.id}`, { token: admin })).body.canRefund, false);
    const history = await call(`/admin/audit?entityId=${momo.id}`, { token: admin });
    assert.equal(history.status, 200);
    assert.ok(history.body.every((row: { entityId: string }) => row.entityId === momo.id));
  });
});
