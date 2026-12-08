import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation, DonationEvent } from "../src/entities";
import { expireStalePayments } from "../src/modules/donations/expiry";
import { call, INTERNAL, startApi, stopApi, validDonation } from "./helpers";

const donations = () => dataSource.getRepository(Donation);
const HOUR = 60 * 60 * 1000;

/** A gift started an hour ago whose simulated provider still answers "pending" (start time in the future). */
async function abandonedGift(method: "mtn_momo" | "card"): Promise<Donation> {
  const body = method === "card" ? { ...validDonation, method, currency: "USD", amount: "25", phone: undefined } : validDonation;
  const created = await call("/donations", { method: "POST", headers: INTERNAL, body });
  const donation = await donations().findOneByOrFail({ reference: created.body.reference });
  const stillPending = method === "card" ? donation.providerReference : `sim-${Date.now() + HOUR}-ok-test`;
  await donations().update(donation.id, { createdAt: new Date(Date.now() - HOUR), providerReference: stillPending });
  return donations().findOneByOrFail({ id: donation.id });
}

describe("abandoned mobile-money payments", () => {
  before(startApi);
  after(stopApi);

  test("expire after 30 minutes; card gifts wait for finance", async () => {
    const momo = await abandonedGift("mtn_momo");
    const card = await abandonedGift("card");
    assert.equal(await expireStalePayments(), 1);
    assert.equal((await donations().findOneByOrFail({ id: momo.id })).status, "failed");
    assert.equal((await donations().findOneByOrFail({ id: card.id })).status, "pending");
    const events = await dataSource.getRepository(DonationEvent).findBy({ donationId: momo.id, source: "system" });
    assert.equal(events.length, 1);
  });

  test("a late confirmation from the provider still records the gift as paid, once", async () => {
    const [momo] = await donations().find({ where: { status: "failed" } });
    await donations().update(momo.id, { providerReference: `sim-${Date.now() - HOUR}-ok-test` });
    await call(`/payments/mtn_momo/callback?reference=${momo.reference}`, { method: "POST" });
    await call(`/payments/mtn_momo/callback?reference=${momo.reference}`, { method: "POST" });
    const paid = await donations().findOneByOrFail({ id: momo.id });
    assert.equal(paid.status, "succeeded");
    assert.ok(paid.receiptNumber);
    assert.equal((await dataSource.getRepository(DonationEvent).findBy({ donationId: momo.id, status: "succeeded" })).length, 1);
  });
});
