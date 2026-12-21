import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation, Donor, Notification, SponsorNotification, SponsorToken, StaffNotification, Student } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { reconcilePaymentAlerts } from "../src/modules/donations/payment-notifications";
import { notifySponsor } from "../src/modules/notifications/sponsor";
import { notifySponsorsOfUpdate } from "../src/modules/notifications/sponsor-events";
import { hashToken } from "../src/modules/sponsorship/sponsor-auth.service";
import { apiBase, call, INTERNAL, staff, startApi, stopApi } from "./helpers";

let admin: string;
let donor: Donor;
let student: Student;
let seq = 0;

const staffRows = (kind: string) => dataSource.getRepository(StaffNotification).countBy({ kind });
const outboxTo = (recipient: string) => dataSource.getRepository(Notification).findBy({ recipient });

async function gift(extra: Partial<Donation> = {}): Promise<Donation> {
  seq += 1;
  return dataSource.getRepository(Donation).save({ reference: `CMP-EVT-${seq}`, donorId: donor.id, amountMinor: 3500, currency: "USD", purpose: "sponsorship", method: "card", provider: "stripe", locale: "en", frequency: "monthly", status: "pending", ...extra });
}

before(async () => {
  await startApi();
  admin = await staff("admin");
  await staff("finance");
  donor = await dataSource.getRepository(Donor).save({ name: "Eve Sponsor", email: "eve@test.local", locale: "en" });
  student = await dataSource.getRepository(Student).save({ code: "evtchild23", fullName: "Evt Child", consent: true, published: true });
});
after(stopApi);

describe("payment events", () => {
  test("a recurring payment failure alerts staff and the sponsor, once, and never for a donor's own cancel", async () => {
    const recurring = await gift({ subscriptionId: "sub_evt" });
    assert.equal(await changeDonationStatus(recurring.id, { status: "failed", source: "provider", note: "card declined" }), true);
    assert.equal(await changeDonationStatus(recurring.id, { status: "failed", source: "provider" }), false, "no second transition, so no second alert");
    assert.equal(await staffRows("payment.renewal-failed"), 2, "admin and finance");
    const mail = await outboxTo("eve@test.local");
    assert.equal(mail.length, 1);
    assert.match(JSON.stringify(mail[0].payload), /did not go through/);
    assert.equal(mail[0].category, "payment");

    const cancelled = await gift({ frequency: "once", method: "mtn_momo", provider: "simulator" });
    await changeDonationStatus(cancelled.id, { status: "failed", source: "donor", note: "Cancelled by the donor" });
    assert.equal(await staffRows("payment.failed"), 0, "an abandoned one-time request is not an alert");
  });

  test("a confirmed payment reaches the sponsor's bell and the staff bell, and test payments are marked", async () => {
    const paid = await gift({ isTest: true, frequency: "once" });
    await changeDonationStatus(paid.id, { status: "succeeded", source: "callback" });
    const rows = await dataSource.getRepository(StaffNotification).findBy({ kind: "payment.received" });
    assert.ok(rows.length >= 2 && rows.every((row) => row.title.startsWith("[Test]")));
    assert.equal(await dataSource.getRepository(SponsorNotification).countBy({ email: "eve@test.local", kind: "sponsor.payment-received" }), 1);
  });

  test("the first payment of a sponsorship announces a new sponsorship once; a reversal is announced", async () => {
    const { Sponsorship } = await import("../src/entities");
    const sponsorship = await dataSource.getRepository(Sponsorship).save({ reference: "SP-EVT-1", donorId: donor.id, studentId: student.id, amountMinor: 3500, currency: "USD", frequency: "monthly", status: "pending" });
    const first = await gift({ sponsorshipId: sponsorship.id });
    await changeDonationStatus(first.id, { status: "succeeded", source: "callback" });
    const second = await gift({ sponsorshipId: sponsorship.id });
    await changeDonationStatus(second.id, { status: "succeeded", source: "callback" });
    assert.equal(await staffRows("sponsorship.started"), 2, "admin and finance (the only accounts here), once each");
    const started = (await dataSource.getRepository(Notification).findBy({ kind: "staff-alert" })).filter((row) => row.dedupeKey.startsWith("sponsorship.started:"));
    assert.equal(started.length, 2, "each of them is also emailed, once");
    assert.match(JSON.stringify(started[0].payload), /\/admin\/sponsorships\//);
    await changeDonationStatus(second.id, { status: "reversed", source: "staff", note: "Refunded" });
    assert.equal(await staffRows("payment.reversed"), 2);
  });

  test("an alert lost after confirming is repaired by the reconciler, without duplicates", async () => {
    const paid = await gift({ frequency: "once", status: "succeeded", confirmedAt: new Date(Date.now() - 10 * 60_000) });
    assert.equal(await reconcilePaymentAlerts(), 1);
    assert.equal(await reconcilePaymentAlerts(), 0);
    assert.equal(await dataSource.getRepository(StaffNotification).countBy({ link: `/admin/donations/${paid.id}` }), 2);
  });
});

describe("sponsor events", () => {
  test("a child update tells only that child's sponsors; the email never names the child", async () => {
    await dataSource.getRepository(Donation).save({ reference: "CMP-EVT-CH", donorId: donor.id, amountMinor: 3500, currency: "USD", purpose: "student", studentId: student.id, method: "card", provider: "stripe", locale: "en", status: "succeeded", confirmedAt: new Date() });
    await dataSource.getRepository(Donor).save({ name: "Other Person", email: "other-person@test.local", locale: "fr" });
    assert.equal(await notifySponsorsOfUpdate(student, { id: "upd-1", title: "School term started" }), 1);
    const inApp = await dataSource.getRepository(SponsorNotification).findBy({ kind: "sponsor.child-update" });
    assert.equal(inApp.length, 1);
    assert.equal(inApp[0].email, "eve@test.local");
    assert.match(inApp[0].title, /Evt Child/, "the signed-in portal may name the child");
    const [mail] = await outboxTo("eve@test.local").then((rows) => rows.filter((row) => row.dedupeKey.startsWith("child-update:")));
    assert.ok(mail);
    assert.equal(JSON.stringify(mail.payload).includes("Evt Child"), false, "no child data in email");
    assert.equal(JSON.stringify(mail.payload).includes("School term started"), false);
    assert.equal(await notifySponsorsOfUpdate(student, { id: "upd-1", title: "School term started" }), 1);
    assert.equal(await dataSource.getRepository(SponsorNotification).countBy({ kind: "sponsor.child-update" }), 1, "same update, same single notification");
  });

  test("the sponsor stream delivers live and only to that sponsor", async () => {
    const token = "live-sponsor-token";
    await dataSource.getRepository(SponsorToken).insert({ id: hashToken(token), email: "live@test.local", kind: "session", expiresAt: new Date(Date.now() + 3_600_000) });
    const controller = new AbortController();
    const mine = await fetch(`${apiBase()}/sponsor/notifications/stream`, { headers: { Authorization: `Bearer ${token}`, ...INTERNAL }, signal: controller.signal });
    assert.equal(mine.status, 200);
    const reader = mine.body!.getReader();
    await notifySponsor({ event: "sponsor.payment-received", email: "someone-else@test.local", title: "Not yours", body: "", dedupeKey: "live-other" });
    await notifySponsor({ event: "sponsor.payment-received", email: "live@test.local", title: "Yours", body: "", dedupeKey: "live-mine" });
    let text = "";
    while (!text.includes("Yours")) text += new TextDecoder().decode((await reader.read()).value);
    controller.abort();
    assert.equal(text.includes("Not yours"), false);
    assert.equal((await fetch(`${apiBase()}/sponsor/notifications/stream`, { headers: INTERNAL })).status, 401);
  });

  test("staff updates for children and letters notify through the real routes", async () => {
    const created = await call(`/admin/students/${student.id}/updates`, { method: "POST", token: admin, body: { title: "Passed the exam", body: "Great news" } });
    assert.equal(created.status, 201);
    assert.equal(await dataSource.getRepository(SponsorNotification).countBy({ kind: "sponsor.child-update", email: "eve@test.local" }), 2);
  });
});
