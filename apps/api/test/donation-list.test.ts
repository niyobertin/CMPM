import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { call, INTERNAL, staff, startApi, stopApi, validDonation } from "./helpers";

async function give(amount: string, confirmed: boolean, extra: Record<string, string> = {}): Promise<string> {
  const { body } = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, amount, ...extra } });
  const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: body.reference });
  if (confirmed) await changeDonationStatus(donation.id, { status: "succeeded", source: "staff", note: "test" });
  return body.reference;
}

describe("donation list for finance", () => {
  let finance = "";
  before(async () => {
    await startApi();
    finance = await staff("finance");
    for (const amount of ["1000", "2000", "3000"]) await give(amount, true);
    await give("4000", false);
    await give("5000", true, { purpose: "campaign", campaign: "school-roofs" });
  });
  after(stopApi);

  test("totals cover every matching donation, not just the page shown", async () => {
    const page = await call("/admin/donations?tests=1&pageSize=2", { token: finance });
    assert.equal(page.body.length, 2);
    const summary = await call("/admin/donations/summary?tests=1", { token: finance });
    assert.deepEqual(summary.body, { count: 5, successful: 4, pending: 1, failed: 0, donors: 1, testSuccessful: 0, received: [{ currency: "RWF", totalMinor: 11000, count: 4 }] });
  });

  test("pages do not overlap and follow the chosen order", async () => {
    const first = await call("/admin/donations?tests=1&pageSize=2&page=1&sort=oldest", { token: finance });
    const second = await call("/admin/donations?tests=1&pageSize=2&page=2&sort=oldest", { token: finance });
    const amounts = [...first.body, ...second.body].map((d: { amountMinor: number }) => d.amountMinor);
    assert.deepEqual(amounts, [1000, 2000, 3000, 4000]);
    assert.equal(first.body[0].donor.name, "Test Donor");
  });

  test("a campaign's status counts only its own gifts", async () => {
    const summary = await call("/admin/donations/summary?tests=1&campaign=school-roofs", { token: finance });
    assert.deepEqual(summary.body, { count: 1, successful: 1, pending: 0, failed: 0, donors: 1, testSuccessful: 0, received: [{ currency: "RWF", totalMinor: 5000, count: 1 }] });
    const list = await call("/admin/donations?tests=1&campaign=school-roofs", { token: finance });
    assert.deepEqual(list.body.map((d: { campaignSlug: string }) => d.campaignSlug), ["school-roofs"]);
  });

  test("editors cannot read the summary", async () => {
    const editor = await staff("editor");
    assert.equal((await call("/admin/donations/summary", { token: editor })).status, 403);
  });
});
