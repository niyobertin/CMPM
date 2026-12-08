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
});
