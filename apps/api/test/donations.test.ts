import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation, DonationEvent, Gift, Notification, StaffNotification } from "../src/entities";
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

  test("a donor can withdraw a pending mobile money request, but only with their signed link", async () => {
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, phone: "0781234570" } });
    const path = `/donations/${created.body.reference}/cancel`;
    assert.equal((await call(`${path}?t=forged`, { method: "POST" })).status, 404);
    const cancelled = await call(`${path}?t=${created.body.token}`, { method: "POST" });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.status, "failed");
    const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
    assert.equal(await dataSource.getRepository(DonationEvent).countBy({ donationId: donation.id, status: "failed", source: "donor" }), 1);
    // Cancelling again changes nothing.
    assert.equal((await call(`${path}?t=${created.body.token}`, { method: "POST" })).body.status, "failed");
    assert.equal(await dataSource.getRepository(DonationEvent).countBy({ donationId: donation.id, status: "failed", source: "donor" }), 1);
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

  test("campaign totals count only confirmed gifts, per currency, for the public bar and Reports", async () => {
    const finance = await staff("finance", "finance-campaign@test.local");
    const give = async (currency: string, amount: string) => {
      const method = currency === "RWF" ? "mtn_momo" : "card";
      const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, purpose: "campaign", campaign: "christmas-food", currency, amount, method } });
      assert.equal(created.status, 201, JSON.stringify(created.body));
      return dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
    };
    // Test-mode gifts count like real ones on this server, so no special handling is needed.
    const confirm = (id: string) => changeDonationStatus(id, { status: "succeeded", source: "callback" });
    await confirm((await give("RWF", "20000")).id);
    await confirm((await give("RWF", "5000")).id);
    await confirm((await give("USD", "40")).id);
    await give("RWF", "999000"); // still pending: never counted

    const totals = (await call("/donations/campaign-totals")).body as { slug: string; currency: string; totalMinor: number }[];
    assert.deepEqual(totals.filter((t) => t.slug === "christmas-food"), [
      { slug: "christmas-food", currency: "RWF", totalMinor: 25000 },
      { slug: "christmas-food", currency: "USD", totalMinor: 4000 },
    ]);
    const report = (await call("/admin/reports", { token: finance })).body as { campaignTotals: { key: string; currency: string; total: string; count: string }[] };
    assert.deepEqual(report.campaignTotals.find((t) => t.key === "christmas-food" && t.currency === "RWF"), { key: "christmas-food", currency: "RWF", total: "25000", count: "2" });
  });

  test("reports narrow confirmed gifts by channel and purpose, and ignore unknown values", async () => {
    const finance = await staff("finance", "finance-reports@test.local");
    const read = async (query: string) => (await call(`/admin/reports${query}`, { token: finance })).body as { byMethod: { key: string }[]; byPurpose: { key: string }[] };
    const card = await read("?method=card");
    assert.ok(card.byMethod.length > 0 && card.byMethod.every((row) => row.key === "card"));
    const campaign = await read("?purpose=campaign");
    assert.ok(campaign.byPurpose.length > 0 && campaign.byPurpose.every((row) => row.key === "campaign"));
    assert.deepEqual((await read("?method=cash&purpose=1;drop")).byMethod, (await read("")).byMethod);
  });

  test("report tables are filtered and paged by the API, with the latest gift's date and time", async () => {
    const finance = await staff("finance", "finance-tables@test.local");
    type Table = { rows: { key: string; at: string | null; name?: string }[]; total: number; page: number; pageSize: number };
    const read = async (query: string) => (await call(`/admin/reports/table?${query}`, { token: finance })).body as Table;
    for (const view of ["months", "channels", "purposes", "campaigns", "donors", "children", "progress", "in-kind"]) {
      assert.equal((await call(`/admin/reports/table?view=${view}&q=a&status=Draft`, { token: finance })).status, 200, view);
    }
    const all = await read("view=channels");
    assert.ok(all.total >= 2 && all.rows.every((row) => !Number.isNaN(Date.parse(row.at ?? ""))));
    const second = await read("view=channels&page=2&pageSize=1");
    assert.deepEqual([second.rows.length, second.total, second.page, second.rows[0].key], [1, all.total, 2, all.rows[1].key]);
    assert.equal((await read("view=channels&method=card")).total, 1);
    assert.equal((await read("view=donors&q=%25")).total, 0);
    assert.equal((await call("/admin/reports/table?view=constructor", { token: finance })).status, 404);
  });

  test("in-kind gifts never distribute more than received", async () => {
    const offered = await call("/gifts", { method: "POST", headers: INTERNAL, body: { category: "school", description: "Exercise books", quantity: "100", unit: "books", delivery: "drop_off", name: "Giver", email: "giver@test.local", locale: "en" } });
    assert.equal(offered.status, 201);
    const alerts = await dataSource.getRepository(StaffNotification).findBy({ kind: "gift.offered" });
    assert.ok(alerts.length > 0, "finance/admin staff are told about the new offer");
    assert.match(alerts[0].title, /New in-kind offer from Giver/);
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

  test("in-kind givers get an email at each step, once, in their language, without staff notes", async () => {
    const finance = await staff("finance", "finance-gift-mail@test.local");
    const offer = async (email: string, locale: string) => {
      const res = await call("/gifts", { method: "POST", headers: INTERNAL, body: { category: "clothing", description: "Jackets", quantity: "12", unit: "jackets", delivery: "drop_off", name: "Mail Giver", email, locale } });
      assert.equal(res.status, 201);
      return (await dataSource.getRepository(Gift).findOneByOrFail({ reference: res.body.reference })).id;
    };
    const mails = (email: string) => dataSource.getRepository(Notification).find({ where: { recipient: email }, order: { createdAt: "ASC" } });
    const move = (id: string, body: Record<string, unknown>) => call(`/admin/gifts/${id}/status`, { method: "POST", token: finance, body });

    const accepted = await offer("gift-fr@test.local", "fr");
    await move(accepted, { status: "approved", note: "INTERNAL: keep in store room" });
    await move(accepted, { status: "received", receivedQuantity: 10 });
    await move(accepted, { status: "received", receivedQuantity: 10 }); // refused twice; still one email
    const fr = await mails("gift-fr@test.local");
    assert.deepEqual(fr.map((m) => m.payload.subject), ["Nous avons reçu votre proposition de don", "Nous acceptons volontiers votre don", "Merci : votre don est arrivé"]);
    assert.ok(String(fr[2].payload.text).includes("10 jackets"));
    assert.ok(fr.every((m) => !JSON.stringify(m.payload).includes("INTERNAL")));

    const declined = await offer("gift-en@test.local", "en");
    await move(declined, { status: "declined" });
    assert.deepEqual((await mails("gift-en@test.local")).map((m) => m.payload.subject), ["We received your gift offer", "About your gift offer"]);
  });
});
