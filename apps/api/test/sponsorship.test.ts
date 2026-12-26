import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { paymentMethods } from "@cmp/shared/enums";
import { dataSource } from "../src/data-source";
import { Donation } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { call, INTERNAL, staff, startApi, stopApi, validDonation } from "./helpers";

const child = {
  fullName: "Test Child",
  school: "GS Test",
  className: "P4",
  location: "Kigali",
  birthYear: 2015,
  background: "Lives with grandmother.",
  monthlyAmountUsd: 20,
  consent: false,
  published: true,
};

async function confirm(reference: string) {
  const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference });
  await changeDonationStatus(donation.id, { status: "succeeded", source: "staff", note: "test" });
}

describe("child sponsorship", () => {
  let editor = "";
  let finance = "";
  let id = "";
  let code = "";
  before(async () => {
    await startApi();
    editor = await staff("editor");
    finance = await staff("finance");
  });
  after(stopApi);

  test("a profile is never public without guardian consent", async () => {
    const created = await call("/admin/students", { method: "POST", token: editor, body: child });
    assert.equal(created.status, 201);
    ({ id, code } = created.body);
    assert.equal(created.body.goalMinor, 2000);
    const updated = await call(`/admin/students/${id}`, { method: "PUT", token: editor, body: child });
    assert.equal(updated.body.published, false);
    assert.equal((await call(`/students/${code}`)).status, 404);
    const refused = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, purpose: "student", studentId: id } });
    assert.equal(refused.status, 400);
  });

  test("the on/off switch hides and shows a child, and showing still needs consent", async () => {
    const blocked = await call(`/admin/students/${id}/visibility`, { method: "PATCH", token: editor, body: { published: true } });
    assert.equal(blocked.status, 400, "no consent yet, so it cannot be shown");
    await call(`/admin/students/${id}`, { method: "PUT", token: editor, body: { ...child, consent: true, published: true } });
    assert.equal((await call(`/students/${code}`)).status, 200);
    const hidden = await call(`/admin/students/${id}/visibility`, { method: "PATCH", token: editor, body: { published: false } });
    assert.deepEqual(hidden.body, { id, published: false });
    assert.equal((await call(`/students/${code}`)).status, 404);
    const shown = await call(`/admin/students/${id}/visibility`, { method: "PATCH", token: editor, body: { published: true } });
    assert.equal(shown.body.published, true);
    assert.equal((await call(`/students/${code}`)).status, 200);
  });

  test("the public sees the full name, never the school or private details", async () => {
    await call(`/admin/students/${id}`, { method: "PUT", token: editor, body: { ...child, consent: true } });
    const [page, list] = await Promise.all([call(`/students/${code}`), call("/students")]);
    for (const profile of [page.body, list.body[0]]) {
      assert.equal(profile.fullName, "Test Child");
      assert.equal(JSON.stringify(profile).includes("Secret"), false);
      assert.equal(JSON.stringify(profile).includes("GS Test"), false);
    }
  });

  test("with consent the link works and gifts + allocations count toward the goal", async () => {
    await call(`/admin/students/${id}`, { method: "PUT", token: editor, body: { ...child, consent: true } });
    assert.equal((await call(`/students/${code}`)).body.funding.status, "needs_sponsor");

    const gift = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, amount: "30000", purpose: "student", studentId: id } });
    await confirm(gift.body.reference);
    const fund = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, amount: "20000", purpose: "student", email: "fund@test.local" } });
    await confirm(fund.body.reference);

    const tooMuch = await call(`/admin/students/${id}/allocations`, { method: "POST", token: finance, body: { amount: 25000, note: "Term fees" } });
    assert.equal(tooMuch.status, 400);
    assert.equal((await call(`/admin/students/${id}/allocations`, { method: "POST", token: finance, body: { amount: 20000, note: "Term fees" } })).status, 201);

    const page = await call(`/students/${code}`);
    assert.equal(page.body.funding.received, 3572);
    assert.equal(page.body.funding.status, "funded");
  });

  test("RWF child gifts support every enabled payment method, including cards", async () => {
    for (const method of paymentMethods) {
      const created = await call("/donations", {
        method: "POST",
        headers: INTERNAL,
        body: { ...validDonation, currency: "RWF", amount: "500", frequency: "once", method, purpose: "student", studentId: id },
      });
      assert.equal(created.status, 201, `${method}: ${JSON.stringify(created.body)}`);
      const donation = await dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
      assert.equal(donation.currency, "RWF");
      assert.equal(donation.amountMinor, 500);
      assert.equal(donation.method, method);
      assert.equal(donation.studentId, id);
    }
  });

  test("editors cannot allocate money; documents need a staff session", async () => {
    assert.equal((await call(`/admin/students/${id}/allocations`, { method: "POST", token: editor, body: { amount: 100, note: "x" } })).status, 403);
    assert.equal((await call(`/admin/students/${id}/records`)).status, 401);
  });
});
