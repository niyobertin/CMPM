import "./setup";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, beforeEach, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation } from "../src/entities";
import { returnPathFromUrl, safeReturnPath } from "@cmp/shared/donations/return-path";
import { sessionParams, verifyStripeSignature } from "../src/modules/donations/providers/stripe";
import { apiBase, call, INTERNAL, startApi, stopApi, validDonation } from "./helpers";

const WEBHOOK_SECRET = "whsec_test_secret";
process.env.STRIPE_SECRET_KEY = "sk_test_123";
process.env.STRIPE_WEBHOOK_SECRET = WEBHOOK_SECRET;

/** Fake Stripe API: one Checkout Session whose payment status the tests set. */
let paymentStatus: "paid" | "unpaid" = "unpaid";
let sessionStatus: "open" | "complete" | "expired" = "open";
let lastSessionBody = "";
const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
  const url = String(input);
  if (!url.startsWith("https://api.stripe.com/")) return realFetch(input, init);
  if (init?.method === "POST") lastSessionBody = String(init.body);
  return Response.json({ id: "cs_test_1", url: "https://checkout.stripe.com/c/pay/cs_test_1", status: sessionStatus, payment_status: paymentStatus });
}) as typeof fetch;

function signed(body: string, secret = WEBHOOK_SECRET, timestamp = Math.floor(Date.now() / 1000)) {
  const signature = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return `t=${timestamp},v1=${signature}`;
}

async function postWebhook(body: string, signature: string) {
  return fetch(`${apiBase()}/payments/stripe/webhook`, { method: "POST", headers: { "Content-Type": "application/json", "Stripe-Signature": signature }, body });
}

async function newCardGift(extra: Record<string, string> = {}) {
  const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "50", method: "card", ...extra } });
  assert.equal(created.status, 201);
  return created.body as { reference: string; token: string; next: { type: string; url: string } };
}

describe("stripe", () => {
  before(startApi);
  after(stopApi);
  beforeEach(() => {
    paymentStatus = "unpaid";
    sessionStatus = "open";
  });

  test("signatures: valid, wrong secret, tampered body and stale timestamp", () => {
    const body = Buffer.from('{"id":"evt_1"}');
    assert.equal(verifyStripeSignature(body, signed(body.toString()), WEBHOOK_SECRET), true);
    assert.equal(verifyStripeSignature(body, signed(body.toString(), "whsec_other"), WEBHOOK_SECRET), false);
    assert.equal(verifyStripeSignature(Buffer.from('{"id":"evt_2"}'), signed(body.toString()), WEBHOOK_SECRET), false);
    assert.equal(verifyStripeSignature(body, signed(body.toString(), WEBHOOK_SECRET, Math.floor(Date.now() / 1000) - 600), WEBHOOK_SECRET), false);
    assert.equal(verifyStripeSignature(body, undefined, WEBHOOK_SECRET), false);
  });

  test("RWF and USD card gifts use their stored minor units", () => {
    const rwf = sessionParams({ reference: "CMP-RWF", amountMinor: 5000, currency: "RWF", description: "Gift", frequency: "once", returnUrl: "http://site/thanks" });
    assert.equal(rwf.get("line_items[0][price_data][currency]"), "rwf");
    assert.equal(rwf.get("line_items[0][price_data][unit_amount]"), "5000");
    const usd = sessionParams({ reference: "CMP-USD", amountMinor: 5000, currency: "USD", description: "Gift", frequency: "once", returnUrl: "http://site/thanks" });
    assert.equal(usd.get("line_items[0][price_data][currency]"), "usd");
    assert.equal(usd.get("line_items[0][price_data][unit_amount]"), "5000");
  });

  test("monthly gifts open a subscription session", () => {
    const params = sessionParams({ reference: "CMP-1", amountMinor: 3500, currency: "USD", description: "Gift", frequency: "monthly", returnUrl: "http://site/thanks" });
    assert.equal(params.get("mode"), "subscription");
    assert.equal(params.get("line_items[0][price_data][recurring][interval]"), "month");
  });

  test("a card gift goes to Checkout and is confirmed by Stripe, not by the webhook body", async () => {
    const gift = await newCardGift();
    assert.equal(gift.next.type, "redirect");
    assert.match(gift.next.url, /checkout\.stripe\.com/);
    assert.match(new URLSearchParams(lastSessionBody).get("success_url") ?? "", new RegExp(`/donate/thank-you/${gift.reference}\\?t=`));

    const event = JSON.stringify({ type: "checkout.session.completed", data: { object: { id: "cs_test_1" } } });
    assert.equal((await postWebhook(event, "t=1,v1=forged")).status, 400);
    assert.equal((await postWebhook(event, signed(event))).status, 200);
    const stillPending = await dataSource.getRepository(Donation).findOneByOrFail({ reference: gift.reference });
    assert.equal(stillPending.status, "pending", "Stripe still says unpaid, so the webhook alone changes nothing");

    paymentStatus = "paid";
    assert.equal((await postWebhook(event, signed(event))).status, 200);
    const paid = await dataSource.getRepository(Donation).findOneByOrFail({ reference: gift.reference });
    assert.equal(paid.status, "succeeded");
    assert.equal(paid.provider, "stripe");
  });

  test("checkout.session.async_payment_failed marks verified unpaid async checkout failed", async () => {
    await dataSource.getRepository(Donation).delete({ providerReference: "cs_test_1" });
    const gift = await newCardGift();
    paymentStatus = "unpaid";
    sessionStatus = "complete";
    const event = JSON.stringify({ type: "checkout.session.async_payment_failed", data: { object: { id: "cs_test_1", payment_status: "unpaid", status: "complete" } } });
    assert.equal((await postWebhook(event, signed(event))).status, 200);
    const failed = await dataSource.getRepository(Donation).findOneByOrFail({ reference: gift.reference });
    assert.equal(failed.status, "failed");
  });

  test("checkout.session.expired marks verified expired checkout failed", async () => {
    await dataSource.getRepository(Donation).delete({ providerReference: "cs_test_1" });
    const gift = await newCardGift();
    paymentStatus = "unpaid";
    sessionStatus = "expired";
    const event = JSON.stringify({ type: "checkout.session.expired", data: { object: { id: "cs_test_1" } } });
    assert.equal((await postWebhook(event, signed(event))).status, 200);
    const failed = await dataSource.getRepository(Donation).findOneByOrFail({ reference: gift.reference });
    assert.equal(failed.status, "failed");
  });

  test("the donor's starting page rides along to the thank-you page, and only if it is a path on our site", async () => {
    await dataSource.getRepository(Donation).delete({ providerReference: "cs_test_1" });
    await newCardGift({ returnTo: "/en/campaigns?x=1" });
    const success = new URLSearchParams(lastSessionBody).get("success_url") ?? "";
    assert.equal(new URL(success).searchParams.get("r"), "/en/campaigns?x=1");
    for (const bad of ["https://evil.example/", "//evil.example", "/\\evil", "javascript:alert(1)", "/en/admin/users", "/en/donate/thank-you/x"]) {
      await dataSource.getRepository(Donation).delete({ providerReference: "cs_test_1" });
      await newCardGift({ returnTo: bad });
      assert.equal(new URL(new URLSearchParams(lastSessionBody).get("success_url") ?? "").searchParams.get("r"), null, bad);
    }
  });

  test("return paths: plain site paths pass, everything else is dropped", () => {
    assert.equal(safeReturnPath("/en/campaigns"), "/en/campaigns");
    assert.equal(safeReturnPath("/en/sponsor/children/abc?tab=x#top"), "/en/sponsor/children/abc?tab=x#top");
    assert.equal(safeReturnPath("en/campaigns"), null);
    assert.equal(safeReturnPath("/a\nb"), null);
    assert.equal(safeReturnPath("/" + "a".repeat(400)), null);
    assert.equal(returnPathFromUrl("https://site.test/en/campaigns?q=1", "site.test"), "/en/campaigns?q=1");
    assert.equal(returnPathFromUrl("https://other.test/en/campaigns", "site.test"), null);
    assert.equal(returnPathFromUrl(null, "site.test"), null);
  });

  test("the status page offers a way back to an open Checkout", async () => {
    await dataSource.getRepository(Donation).delete({ providerReference: "cs_test_1" });
    const gift = await newCardGift();
    const status = await call(`/donations/${gift.reference}?t=${gift.token}`);
    assert.equal(status.body.status, "pending");
    assert.match(status.body.checkoutUrl, /checkout\.stripe\.com/);
  });
});
