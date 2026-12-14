import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import type { DonationStatus } from "@cmp/shared/enums";
import { dataSource } from "../src/data-source";
import { Donation, Donor } from "../src/entities";
import { apiBase, call, staff, startApi, stopApi } from "./helpers";

const inside = new Date("2026-12-08T10:00:00Z");
let reference = 0;

async function donor(name: string): Promise<string> {
  const saved = await dataSource
    .getRepository(Donor)
    .save({
      name,
      type: "individual",
      organization: null,
      email: `${name}@test.local`,
      phone: null,
      locale: "en",
    });
  return saved.id;
}

async function gift(options: {
  donorId: string;
  currency: "RWF" | "USD";
  amountMinor: number;
  status: DonationStatus;
  createdAt?: Date;
}): Promise<void> {
  reference += 1;
  const createdAt = options.createdAt ?? inside;
  await dataSource.getRepository(Donation).insert({
    reference: `CMP-SUMMARY-${reference}`,
    donorId: options.donorId,
    amountMinor: options.amountMinor,
    currency: options.currency,
    purpose: "general",
    campaignSlug: null,
    studentId: null,
    frequency: "once",
    anonymous: false,
    method: options.currency === "RWF" ? "mtn_momo" : "card",
    status: options.status,
    provider: "test",
    providerReference: `test-${reference}`,
    payerPhone: null,
    message: null,
    locale: "en",
    isTest: false,
    confirmedAt: options.status === "succeeded" ? createdAt : null,
    createdAt,
    updatedAt: createdAt,
  });
}

describe("donation dashboard summary", () => {
  let finance = "";
  before(async () => {
    await startApi();
    finance = await staff("finance", "finance-summary@test.local");
  });
  after(stopApi);

  test("mixed RWF/USD, pending/failed, confirmed totals, donors and export in a date range", async () => {
    const first = await donor("First");
    const second = await donor("Second");
    await gift({
      donorId: first,
      currency: "RWF",
      amountMinor: 4_850_000,
      status: "succeeded",
    });
    await gift({
      donorId: second,
      currency: "USD",
      amountMinor: 245_000,
      status: "succeeded",
    });
    await gift({
      donorId: first,
      currency: "RWF",
      amountMinor: 500_000,
      status: "succeeded",
    });
    await gift({
      donorId: first,
      currency: "USD",
      amountMinor: 2_500,
      status: "succeeded",
    });
    await gift({
      donorId: second,
      currency: "USD",
      amountMinor: 5_000,
      status: "pending",
    });
    await gift({
      donorId: second,
      currency: "RWF",
      amountMinor: 7_000,
      status: "failed",
    });
    await gift({
      donorId: first,
      currency: "RWF",
      amountMinor: 9_000,
      status: "cancelled",
    });
    await gift({
      donorId: second,
      currency: "USD",
      amountMinor: 99_999,
      status: "reversed",
    });
    await gift({
      donorId: first,
      currency: "RWF",
      amountMinor: 999_000,
      status: "succeeded",
      createdAt: new Date("2026-12-07T10:00:00Z"),
    });
    await gift({
      donorId: second,
      currency: "USD",
      amountMinor: 999_000,
      status: "succeeded",
      createdAt: new Date("2026-12-09T10:00:00Z"),
    });

    const response = await call(
      "/admin/donations/summary?tests=1&from=2026-12-08&to=2026-12-08",
      { token: finance },
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.received, [
      { currency: "RWF", totalMinor: 5_350_000, count: 2 },
      { currency: "USD", totalMinor: 247_500, count: 2 },
    ]);
    assert.equal(response.body.successful, 4);
    assert.equal(response.body.donors, 2);
    assert.equal(response.body.pending, 1);
    assert.equal(response.body.failed, 2);
    assert.equal(response.body.count, 8);

    const csvResponse = await fetch(
      `${apiBase()}/admin/donations.csv?tests=1&from=2026-12-08&to=2026-12-08`,
      { headers: { Authorization: `Bearer ${finance}` } },
    );
    assert.equal(csvResponse.status, 200);
    const csv = await csvResponse.text();
    assert.ok(csv.includes('"currency"'));
    assert.ok(csv.includes('"RWF"'));
    assert.ok(csv.includes('"USD"'));
  });

  test("a date range with no donations returns zeros for both currencies", async () => {
    const response = await call(
      "/admin/donations/summary?tests=1&from=2027-01-01&to=2027-01-02",
      { token: finance },
    );
    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      count: 0,
      received: [],
      successful: 0,
      pending: 0,
      failed: 0,
      donors: 0,
      testSuccessful: 0,
    });
  });
});
