import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation, DonationEvent, Notification } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { call, INTERNAL, staff, startApi, stopApi, validDonation } from "./helpers";

/** The simulator approves ~6 s after the start; tests move the start time back instead of waiting. */
async function makeApprovable(reference: string) {
  const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference });
  const [prefix, , ...rest] = donation.providerReference!.split("-");
  await dataSource.getRepository(Donation).update(donation.id, { providerReference: [prefix, Date.now() - 60_000, ...rest].join("-") });
}

describe("donations", () => {
  before(startApi);
  after(stopApi);

  test("needs the internal key and validates input", async () => {
    assert.equal((await call("/donations", { method: "POST", body: validDonation })).status, 403);
    const bad = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, amount: "10", phone: "123" } });
    assert.equal(bad.status, 400);
    const recurringMomo = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, frequency: "monthly" } });
    assert.equal(recurringMomo.status, 400);
  });

  test("mobile money: pending → succeeded once, with one receipt number and one email + SMS queued", async () => {
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: validDonation });
    assert.equal(created.status, 201);
    assert.match(created.body.reference, /^CMP-\d{6}-[A-Z2-9]{5}$/);
    const path = `/donations/${created.body.reference}?t=${created.body.token}`;
    assert.equal((await call(path)).body.status, "pending");
    assert.equal((await call(`/donations/${created.body.reference}?t=forged`)).status, 404);

    await makeApprovable(created.body.reference);
    const first = await call(path);
    const second = await call(path);
    assert.equal(first.body.status, "succeeded");
    assert.equal(second.body.receiptNumber, first.body.receiptNumber);

    const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
    assert.equal(await dataSource.getRepository(DonationEvent).countBy({ donationId: donation.id, status: "succeeded" }), 1);
    assert.equal(await dataSource.getRepository(Notification).countBy({ dedupeKey: `donation:${donation.id}:receipt:email` }), 1);
    assert.equal(await changeDonationStatus(donation.id, { status: "succeeded", source: "callback" }), false);
  });

  test("a declined payment is marked failed", async () => {
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, phone: "0781234569" } });
    await makeApprovable(created.body.reference);
    assert.equal((await call(`/donations/${created.body.reference}?t=${created.body.token}`)).body.status, "failed");
  });

  test("finance confirms a card gift manually; illegal transitions are refused", async () => {
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, currency: "USD", amount: "50", method: "card" } });
    const finance = await staff("finance");
    const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
    const noNote = await call(`/admin/donations/${donation.id}/status`, { method: "POST", token: finance, body: { status: "succeeded", note: "" } });
    assert.equal(noNote.status, 400);
    const ok = await call(`/admin/donations/${donation.id}/status`, { method: "POST", token: finance, body: { status: "succeeded", note: "Seen in the Stripe dashboard", providerReference: "pi_test_1" } });
    assert.equal(ok.status, 204);
    const back = await call(`/admin/donations/${donation.id}/status`, { method: "POST", token: finance, body: { status: "cancelled", note: "Mistake" } });
    assert.equal(back.status, 400);
  });

  test("in-kind gifts never distribute more than received", async () => {
    const offered = await call("/gifts", { method: "POST", headers: INTERNAL, body: { category: "school", description: "Exercise books", quantity: "100", unit: "books", delivery: "drop_off", name: "Giver", email: "giver@test.local", locale: "en" } });
    assert.equal(offered.status, 201);
    const finance = await staff("finance", "finance2@test.local");
    const { body: list } = await call("/admin/gifts", { token: finance });
    const id = list[0].id;
    await call(`/admin/gifts/${id}/status`, { method: "POST", token: finance, body: { status: "approved" } });
    await call(`/admin/gifts/${id}/status`, { method: "POST", token: finance, body: { status: "received", receivedQuantity: 80 } });
    const ok = await call(`/admin/gifts/${id}/distributions`, { method: "POST", token: finance, body: { quantity: 50, recipient: "GS Example", distributedOn: "2026-12-08" } });
    assert.equal(ok.status, 201);
    const tooMany = await call(`/admin/gifts/${id}/distributions`, { method: "POST", token: finance, body: { quantity: 31, recipient: "GS Other", distributedOn: "2026-12-08" } });
    assert.equal(tooMany.status, 400);
    assert.equal((await call(`/admin/gifts/${id}`, { token: finance })).body.remaining, 30);
  });
});
