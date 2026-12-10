import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { call, INTERNAL, staff, startApi, stopApi, upload, validDonation } from "./helpers";

function settlementForm(fields: Record<string, string>, csv?: string): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  if (csv) form.set("file", new Blob([csv], { type: "text/csv" }), "statement.csv");
  return form;
}

describe("settlement reconciliation", () => {
  before(startApi);
  after(stopApi);

  test("matches lines, flags differences and unknown references, lists unsettled gifts", async () => {
    const finance = await staff("finance");
    const created = await call("/donations", { method: "POST", headers: INTERNAL, body: validDonation });
    const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
    await changeDonationStatus(donation.id, { status: "succeeded", source: "staff" });
    await dataSource.getRepository(Donation).update(donation.id, { isTest: false }); // count it as real money for this check

    assert.equal((await call("/admin/reconciliation/outstanding", { token: finance })).body.length, 1);

    const header = { provider: "mtn_momo", bankReference: "BK-1", settledOn: "2026-12-08", currency: "RWF" };
    const badTotals = await upload("/admin/settlements", settlementForm({ ...header, gross: "100", fees: "10", net: "50" }), finance);
    assert.equal(badTotals.status, 400);

    const csv = `reference,amount,fee\n${donation.reference},9000,90\nUNKNOWN-1,5000,50\n`;
    const saved = await upload("/admin/settlements", settlementForm({ ...header, gross: "14000", fees: "140", net: "13860" }, csv), finance);
    assert.equal(saved.status, 201);
    assert.equal(saved.body.lines, 2);

    const detail = await call(`/admin/settlements/${saved.body.id}`, { token: finance });
    const statuses = detail.body.items.map((item: { status: string }) => item.status).sort();
    assert.deepEqual(statuses, ["amount_differs", "no_donation"]);
    assert.equal(detail.body.difference, 0);
    assert.equal((await call("/admin/reconciliation/outstanding", { token: finance })).body.length, 0);
  });

  test("a settlement can be corrected, re-matched by hand, given a new statement or deleted", async () => {
    const finance = await staff("finance", "finance-fix@test.local");
    const realGift = async (amount: string) => {
      const created = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, amount } });
      const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
      await changeDonationStatus(donation.id, { status: "succeeded", source: "staff" });
      await dataSource.getRepository(Donation).update(donation.id, { isTest: false });
      return donation;
    };
    const gift = await realGift("7000");
    const header = { provider: "mtn_momo", bankReference: "BK-FIX", settledOn: "2026-12-09", currency: "RWF" };
    const saved = await upload("/admin/settlements", settlementForm({ ...header, gross: "7000", fees: "70", net: "6930" }, "reference,amount,fee\nTYPO-REF,7000,70\n"), finance);
    const id = saved.body.id;
    const lineId = (await call(`/admin/settlements/${id}`, { token: finance })).body.items[0].id;

    // Link the unmatched line by hand; unknown references and other people's lines are refused.
    assert.equal((await call(`/admin/settlements/${id}/items/${lineId}`, { method: "PATCH", token: finance, body: { donationReference: "CMP-NOPE" } })).status, 400);
    assert.equal((await call(`/admin/settlements/${id}/items/${lineId}`, { method: "PATCH", token: finance, body: { donationReference: gift.reference } })).status, 204);
    assert.equal((await call(`/admin/settlements/${id}`, { token: finance })).body.items[0].status, "matched");
    const editor = await staff("editor", "editor-fix@test.local");
    assert.equal((await call(`/admin/settlements/${id}/items/${lineId}`, { method: "PATCH", token: editor, body: { donationReference: null } })).status, 403);

    // A second settlement can't claim the same gift.
    const other = await upload("/admin/settlements", settlementForm({ ...header, bankReference: "BK-OTHER", gross: "7000", fees: "0", net: "7000" }, "reference,amount,fee\nX-1,7000,0\n"), finance);
    const otherLine = (await call(`/admin/settlements/${other.body.id}`, { token: finance })).body.items[0].id;
    assert.equal((await call(`/admin/settlements/${other.body.id}/items/${otherLine}`, { method: "PATCH", token: finance, body: { donationReference: gift.reference } })).status, 400);

    // Correct the details and replace the statement: lines are matched again.
    const fixed = await upload(`/admin/settlements/${id}`, settlementForm({ ...header, bankReference: "BK-FIX-2", gross: "7000", fees: "100", net: "6900", note: "fees corrected" }, `reference,amount,fee\n${gift.reference},7000,100\n`), finance, "PUT");
    assert.equal(fixed.status, 200);
    const after = (await call(`/admin/settlements/${id}`, { token: finance })).body;
    assert.deepEqual([after.bankReference, after.feesMinor, after.items.length, after.items[0].status], ["BK-FIX-2", 100, 1, "matched"]);

    // Delete: the gift is outstanding again; the donation itself is untouched.
    assert.equal((await call(`/admin/settlements/${id}`, { method: "DELETE", token: finance })).status, 204);
    assert.equal((await call(`/admin/settlements/${id}`, { token: finance })).status, 404);
    const outstanding = (await call("/admin/reconciliation/outstanding", { token: finance })).body as { reference: string }[];
    assert.ok(outstanding.some((row) => row.reference === gift.reference));
    assert.equal((await dataSource.getRepository(Donation).findOneByOrFail({ id: gift.id })).status, "succeeded");
  });
});
