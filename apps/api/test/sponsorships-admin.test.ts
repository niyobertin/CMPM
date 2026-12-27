import "./setup";
import assert from "node:assert/strict";
import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { AuditLog, ChildMessage, Donation, Donor, SponsorAccount, Sponsorship, SponsorToken, Student } from "../src/entities";
import { changeDonationStatus } from "../src/modules/donations/lifecycle";
import { sendAutomaticReminders } from "../src/modules/sponsorship/reminders";
import { apiBase, call, INTERNAL, staff, startApi, stopApi, validDonation } from "./helpers";

const MAIL_DIR = path.resolve(".mail-test");

async function emailedToken(to: string): Promise<string> {
  const files = (await readdir(MAIL_DIR)).filter((name) => name.includes(to.replace(/[^a-z0-9@.]/gi, "_"))).sort();
  const raw = (await readFile(path.join(MAIL_DIR, files.at(-1)!), "utf8")).replace(/=\r?\n/g, "").replace(/=3D/g, "=");
  return raw.match(/token=([A-Za-z0-9_-]{20,})/)![1];
}

async function createGift(body: Record<string, unknown>) {
  const created = await call("/donations", { method: "POST", headers: INTERNAL, body });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  return dataSource.getRepository(Donation).findOneByOrFail({ reference: created.body.reference });
}

async function confirmDonation(id: string) {
  return changeDonationStatus(id, { status: "succeeded", source: "staff", note: "test" });
}

async function csv(path: string, token: string) {
  const response = await fetch(`${apiBase()}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  return { status: response.status, type: response.headers.get("content-type"), text: await response.text() };
}

describe("unified sponsors and sponsorship agreements", () => {
  let admin = "";
  let editor = "";
  let finance = "";
  let viewer = "";
  let childA = "";
  let childB = "";
  let childC = "";
  let guestDonorId = "";
  let guestGiftId = "";
  let linkDonorId = "";
  let linkSponsorAccountId = "";
  let linkedPortalToken = "";

  before(async () => {
    await rm(MAIL_DIR, { recursive: true, force: true });
    await startApi();
    [admin, editor, finance, viewer] = await Promise.all([
      staff("admin", "admin-sponsors@test.local"),
      staff("editor", "editor-sponsors@test.local"),
      staff("finance", "finance-sponsors@test.local"),
      staff("viewer", "viewer-sponsors@test.local"),
    ]);
    const students = () => dataSource.getRepository(Student);
    childA = (await students().save({ code: "childaaaaa1", fullName: "Aline Child", consent: true, published: true, school: "GS A" })).id;
    childB = (await students().save({ code: "childbbbbb2", fullName: "Bruno Child", consent: true, published: true, school: "GS B" })).id;
    childC = (await students().save({ code: "childccccc3", fullName: "Celine Child", consent: true, published: true, school: "GS C" })).id;
  });
  after(stopApi);

  test("a guest gift creates a pending agreement; confirmation activates it once", async () => {
    const gift = await createGift({
      ...validDonation,
      purpose: "student",
      studentId: childA,
      email: "guest1@test.local",
      name: "Alice Guest",
      amount: "10000",
      currency: "RWF",
    });
    guestGiftId = gift.id;
    assert.ok(gift.sponsorshipId, "the gift is linked to a sponsorship");
    const pending = await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: gift.sponsorshipId! });
    assert.equal(pending.status, "pending");
    assert.equal(pending.amountMinor, 10000);
    assert.equal(pending.currency, "RWF");

    const donor = await dataSource.getRepository(Donor).findOneByOrFail({ email: "guest1@test.local" });
    guestDonorId = donor.id;
    assert.equal(donor.isSponsor, true);

    const pendingList = await call("/admin/sponsors?page=1&q=guest1", { token: editor });
    assert.equal(pendingList.status, 200);
    assert.equal(pendingList.body.total, 1);
    const pendingRow = pendingList.body.sponsors[0];
    assert.equal(pendingRow.accountType, "guest");
    assert.equal(pendingRow.status, "pending");
    assert.equal(pendingRow.pendingAttempts, 1);
    assert.equal(pendingRow.gifts, 0);
    assert.deepEqual(pendingRow.given, []);

    const pendingAgreements = await call(`/admin/sponsorships?page=1&q=${pending.reference}`, { token: editor });
    assert.equal(pendingAgreements.status, 200);
    const pendingAgreement = pendingAgreements.body.sponsorships[0];
    assert.equal(pendingAgreement.reference, pending.reference);
    assert.equal(pendingAgreement.paymentStatus, "pending");
    assert.deepEqual(pendingAgreement.paid, []);

    assert.equal(await confirmDonation(gift.id), true);
    assert.equal(await confirmDonation(gift.id), false, "duplicate confirmation/webhook is ignored");
    const active = await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: pending.id });
    assert.equal(active.status, "active");
    assert.ok(active.startedAt);
    assert.ok(active.lastPaymentAt);
    assert.equal(await dataSource.getRepository(Sponsorship).countBy({ donorId: donor.id, studentId: childA }), 1);

    const activeRow = (await call("/admin/sponsors?page=1&q=guest1", { token: editor })).body.sponsors[0];
    assert.equal(activeRow.status, "active");
    assert.equal(activeRow.gifts, 1);
    assert.deepEqual(activeRow.given, [{ currency: "RWF", amountMinor: 10000 }]);
    assert.equal(activeRow.children, 1);
    assert.equal(activeRow.activeChildren, 1);

    const activeAgreement = (await call(`/admin/sponsorships?page=1&q=${pending.reference}`, { token: editor })).body.sponsorships[0];
    assert.equal(activeAgreement.status, "active");
    assert.equal(activeAgreement.paymentStatus, "paid");
    assert.deepEqual(activeAgreement.paid, [{ currency: "RWF", amountMinor: 10000 }]);
  });

  test("pending and failed attempts are shown but never counted as revenue", async () => {
    const pending = await createGift({
      ...validDonation,
      purpose: "student",
      studentId: childA,
      email: "guest1@test.local",
      name: "Alice Guest",
      amount: "5000",
      currency: "RWF",
    });
    const failed = await createGift({
      ...validDonation,
      purpose: "student",
      studentId: childB,
      email: "guest2@test.local",
      name: "Bob Guest",
      amount: "8000",
      currency: "RWF",
    });
    await changeDonationStatus(failed.id, { status: "failed", source: "provider", note: "Declined" });

    const guest1 = (await call("/admin/sponsors?page=1&q=guest1", { token: editor })).body.sponsors[0];
    assert.equal(guest1.pendingAttempts, 1);
    assert.deepEqual(guest1.given, [{ currency: "RWF", amountMinor: 10000 }], "pending gifts are excluded");

    const guest2 = (await call("/admin/sponsors?page=1&q=guest2", { token: editor })).body.sponsors[0];
    assert.equal(guest2.status, "pending");
    assert.equal(guest2.gifts, 0);
    assert.equal(guest2.activeSponsorships, 0);
    assert.equal(guest2.pendingSponsorships, 1);
    assert.deepEqual(guest2.given, []);

    const failedSponsorship = await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: failed.sponsorshipId! });
    const failedAgreement = (await call(`/admin/sponsorships?page=1&q=${failedSponsorship.reference}`, { token: editor })).body;
    const failedRow = failedAgreement.sponsorships.find((row: { id: string }) => row.id === failed.sponsorshipId);
    assert.equal(failedRow.paymentStatus, "failed");
    assert.deepEqual(failedRow.paid, []);

    const activeSponsorship = await dataSource.getRepository(Sponsorship).findOneByOrFail({ id: pending.sponsorshipId! });
    const pendingAgreement = (await call(`/admin/sponsorships?page=1&q=${activeSponsorship.reference}`, { token: editor })).body;
    assert.equal(pendingAgreement.sponsorships[0].paymentStatus, "pending");
    assert.equal(pendingAgreement.sponsorships[0].paid[0].amountMinor, 10000);
  });

  test("a sponsor can have several children and currencies; duplicates, writes and roles are enforced", async () => {
    const usd = await call("/admin/sponsorships", {
      method: "POST",
      token: editor,
      body: { sponsorId: guestDonorId, studentId: childB, amountMinor: 6500, currency: "USD", frequency: "monthly", status: "active" },
    });
    assert.equal(usd.status, 201, JSON.stringify(usd.body));
    assert.match(usd.body.reference, /^SP-[A-F0-9]{8}$/);

    const duplicate = await call("/admin/sponsorships", {
      method: "POST",
      token: editor,
      body: { sponsorId: guestDonorId, studentId: childB, amountMinor: 1000, currency: "USD", frequency: "monthly", status: "active" },
    });
    assert.equal(duplicate.status, 400, "one live agreement per sponsor and child");

    const rwf = await call("/admin/sponsorships", {
      method: "POST",
      token: admin,
      body: { sponsorId: guestDonorId, studentId: childC, amountMinor: 20000, currency: "RWF", frequency: "monthly", status: "active" },
    });
    assert.equal(rwf.status, 201);

    const detail = await call(`/admin/sponsors/${guestDonorId}`, { token: editor });
    assert.equal(detail.status, 200);
    assert.equal(detail.body.summary.activeChildren, 3);
    assert.deepEqual(detail.body.summary.monthlyPledges, [
      { currency: "RWF", amountMinor: 20000 },
      { currency: "USD", amountMinor: 6500 },
    ]);
    assert.deepEqual(detail.body.summary.totalPaid, [{ currency: "RWF", amountMinor: 10000 }]);
    assert.equal(detail.body.summary.outstanding.length, 2, "active monthly agreements not yet paid this month");
    assert.equal(detail.body.children.length, 3);
    assert.ok(detail.body.payments.length >= 2, "pending and confirmed payments are visible");
    assert.ok(detail.body.payments.some((payment: { status: string }) => payment.status === "pending"));
    assert.ok(detail.body.activity.length > 0);

    const stats = (await call("/admin/sponsorships?page=1", { token: editor })).body.stats;
    assert.deepEqual(stats.monthlyByCurrency, [
      { currency: "RWF", amountMinor: 20000 },
      { currency: "USD", amountMinor: 6500 },
    ]);
    assert.deepEqual(stats.paidByCurrency, [{ currency: "RWF", amountMinor: 10000 }]);

    const paused = await call(`/admin/sponsorships/${usd.body.id}`, { method: "PATCH", token: editor, body: { status: "paused", amountMinor: 7500 } });
    assert.equal(paused.status, 200);
    assert.equal(paused.body.status, "paused");
    assert.equal(paused.body.amountMinor, 7500);

    const archived = await call(`/admin/sponsorships/${usd.body.id}`, { method: "DELETE", token: editor });
    assert.equal(archived.status, 204);
    const archivedDetail = await call(`/admin/sponsorships/${usd.body.id}`, { token: editor });
    assert.equal(archivedDetail.body.sponsorship.status, "archived");
    assert.equal(archivedDetail.body.sponsorship.amountMinor, 7500, "archived history is kept");
    const archivedList = await call("/admin/sponsorships?page=1&status=archived", { token: editor });
    assert.equal(archivedList.body.total, 1);
    const replacement = await call("/admin/sponsorships", {
      method: "POST",
      token: editor,
      body: { sponsorId: guestDonorId, studentId: childB, amountMinor: 3000, currency: "USD", frequency: "once", status: "active" },
    });
    assert.equal(replacement.status, 201, "a new agreement is allowed after the old one is archived");

    const badSponsor = await call("/admin/sponsorships", {
      method: "POST",
      token: editor,
      body: { sponsorId: "00000000-0000-4000-8000-000000000000", studentId: childA, amountMinor: 100, currency: "USD", frequency: "monthly", status: "active" },
    });
    assert.equal(badSponsor.status, 400);

    assert.equal((await call("/admin/sponsorships", { method: "POST", token: finance, body: {} })).status, 403);
    assert.equal((await call("/admin/sponsorships?page=1", { token: finance })).status, 200);
    assert.equal((await call("/admin/sponsorships?page=1", { token: viewer })).status, 403);
    assert.equal((await call(`/admin/sponsorships/${usd.body.id}`, { token: viewer })).status, 403);
  });

  test("inviting a guest links the existing profile once, keeps history and is audited", async () => {
    const created = await call("/admin/sponsors", {
      method: "POST",
      token: editor,
      body: { name: "Link Me", email: "linkme@test.local", phone: "0788111222", country: "RW", locale: "fr" },
    });
    assert.equal(created.status, 201);
    const duplicate = await call("/admin/sponsors", {
      method: "POST",
      token: editor,
      body: { name: "Copy", email: "linkme@test.local" },
    });
    assert.equal(duplicate.status, 400);

    const gift = await createGift({
      ...validDonation,
      purpose: "student",
      studentId: childA,
      email: "linkme@test.local",
      name: "Link Me",
      amount: "12000",
      currency: "RWF",
    });
    await confirmDonation(gift.id);
    linkDonorId = created.body.id;
    const letter = await dataSource.getRepository(ChildMessage).save({
      studentId: childA,
      donorId: linkDonorId,
      subject: "Before linking",
      body: "A letter written before the portal account existed.",
      locale: "en",
    });

    const invited = await call(`/admin/sponsors/${linkDonorId}/invite`, { method: "POST", token: editor });
    assert.equal(invited.status, 200);
    const token = await emailedToken("linkme@test.local");
    const tokenRow = await dataSource.getRepository(SponsorToken).findOneByOrFail({ email: "linkme@test.local", kind: "link" });
    assert.equal(tokenRow.usedAt, null);
    const minutes = (tokenRow.expiresAt.getTime() - Date.now()) / 60000;
    assert.ok(minutes > 20 && minutes <= 31, "invitation expires in about 30 minutes");

    const session = await call("/sponsor/session", { method: "POST", headers: INTERNAL, body: { token } });
    assert.equal(session.status, 200, JSON.stringify(session.body));
    linkedPortalToken = session.body.token;

    const accounts = await dataSource.getRepository(SponsorAccount).findBy({ email: "linkme@test.local" });
    assert.equal(accounts.length, 1);
    linkSponsorAccountId = accounts[0].id;
    assert.ok(accounts[0].emailVerifiedAt);
    const donors = await dataSource.getRepository(Donor).findBy({ email: "linkme@test.local" });
    assert.equal(donors.length, 1, "no duplicate sponsor profile is created");
    assert.equal(donors[0].id, linkDonorId);
    assert.equal(donors[0].sponsorAccountId, linkSponsorAccountId);
    assert.equal(await dataSource.getRepository(Sponsorship).countBy({ donorId: linkDonorId, studentId: childA }), 1);

    assert.ok(await dataSource.getRepository(AuditLog).existsBy({ action: "link", entity: "sponsor", entityId: linkDonorId }));

    const portal = await call("/sponsor/me", { headers: INTERNAL, token: linkedPortalToken });
    assert.equal(portal.status, 200);
    assert.equal(portal.body.children.length, 1);
    assert.equal(portal.body.children[0].id, childA);
    assert.deepEqual(portal.body.totals, [{ currency: "RWF", amountMinor: 12000 }]);
    assert.equal(portal.body.children[0].letters[0].subject, letter.subject, "letters written before linking are kept");
    assert.equal(portal.body.gifts[0].status, "succeeded");

    assert.equal((await call("/sponsor/session", { method: "POST", headers: INTERNAL, body: { token } })).status, 400, "invitation works once");
    assert.equal((await call("/sponsor/link", { method: "POST", headers: INTERNAL, body: { token } })).status, 400);

    const registered = await call("/admin/sponsors?page=1&type=registered&q=linkme", { token: editor });
    assert.equal(registered.body.total, 1);
    assert.equal(registered.body.sponsors[0].id, linkDonorId);
    assert.equal(registered.body.sponsors[0].accountType, "registered");
    assert.equal(registered.body.sponsors[0].status, "active");
    assert.equal(registered.body.sponsors[0].verified, true);
    const byAccount = await call(`/admin/sponsors/${linkSponsorAccountId}`, { token: editor });
    assert.equal(byAccount.body.sponsor.id, linkDonorId, "detail can be opened by account id too");

    const expiredCreated = await call("/admin/sponsors", {
      method: "POST",
      token: editor,
      body: { name: "Expired Invite", email: "expired@test.local" },
    });
    assert.equal(expiredCreated.status, 201);
    assert.equal((await call(`/admin/sponsors/${expiredCreated.body.id}/invite`, { method: "POST", token: editor })).status, 200);
    const expiredToken = await emailedToken("expired@test.local");
    await dataSource.getRepository(SponsorToken).update(
      { email: "expired@test.local", kind: "link" },
      { expiresAt: new Date(Date.now() - 60_000) },
    );
    assert.equal((await call("/sponsor/link", { method: "POST", headers: INTERNAL, body: { token: expiredToken } })).status, 400);
    assert.equal(await dataSource.getRepository(SponsorAccount).countBy({ email: "expired@test.local" }), 0);

    assert.equal((await call(`/admin/sponsors/${linkDonorId}`, { method: "DELETE", token: editor })).status, 204);
    const archivedRow = (await call(`/admin/sponsors/${linkDonorId}`, { token: editor })).body.sponsor;
    assert.equal(archivedRow.status, "archived");
    assert.equal(archivedRow.accountActive, false);
    assert.equal(await dataSource.getRepository(Donation).countBy({ donorId: linkDonorId }), 1, "financial history is kept");
    assert.equal(await dataSource.getRepository(Sponsorship).countBy({ donorId: linkDonorId }), 1);
    const afterArchive = await call("/sponsor/me", { headers: INTERNAL, token: linkedPortalToken });
    assert.ok([401, 403].includes(afterArchive.status), "an archived sponsor loses portal access");
  });

  test("pagination, search, filters, sorting and CSV exports work on the server", async () => {
    const first = await call("/admin/sponsors?page=1&pageSize=1", { token: editor });
    assert.equal(first.status, 200);
    assert.equal(first.body.sponsors.length, 1);
    assert.ok(first.body.total >= 4);
    assert.equal(first.body.stats.total, first.body.stats.registered + first.body.stats.guest);
    assert.equal((await call("/admin/sponsors?page=1", { token: editor })).body.total, first.body.stats.total);
    const second = await call("/admin/sponsors?page=2&pageSize=1", { token: editor });
    assert.notEqual(second.body.sponsors[0].id, first.body.sponsors[0].id);

    assert.equal((await call("/admin/sponsors?page=1&q=guest2", { token: editor })).body.total, 1);
    const guests = await call("/admin/sponsors?page=1&type=guest&pageSize=100", { token: editor });
    assert.ok(guests.body.sponsors.every((row: { accountType: string }) => row.accountType === "guest"));
    const archived = await call("/admin/sponsors?page=1&status=archived", { token: editor });
    assert.ok(archived.body.total >= 1);
    assert.ok(archived.body.sponsors.every((row: { status: string }) => row.status === "archived"));
    const byName = await call("/admin/sponsors?page=1&sort=name&pageSize=100", { token: editor });
    const names = byName.body.sponsors.map((row: { name: string }) => row.name);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
    const legacy = await call("/admin/sponsors", { token: editor });
    assert.ok(Array.isArray(legacy.body));
    assert.ok(legacy.body.some((row: { id: string }) => row.id === guestDonorId));

    const sponsorCsv = await csv("/admin/sponsors.csv?type=all", editor);
    assert.equal(sponsorCsv.status, 200);
    assert.match(sponsorCsv.type ?? "", /text\/csv/);
    const sponsorLines = sponsorCsv.text.replace(/^\uFEFF/, "").trim().split("\r\n");
    assert.match(sponsorLines[0], /paid_usd_minor/);
    assert.match(sponsorLines[0], /paid_rwf_minor/);
    assert.match(sponsorLines[0], /monthly_rwf_minor/);
    assert.equal(sponsorLines.length - 1, first.body.stats.total);
    assert.ok(sponsorLines.some((line) => line.includes("guest1@test.local") && line.includes('"10000"')));
    assert.ok(await dataSource.getRepository(AuditLog).existsBy({ action: "export", entity: "sponsor" }));

    const usdAgreements = await call("/admin/sponsorships?page=1&currency=USD&status=active", { token: editor });
    assert.ok(usdAgreements.body.sponsorships.every((row: { currency: string; status: string }) => row.currency === "USD" && row.status === "active"));
    const agreementCsv = await csv("/admin/sponsorships.csv?currency=USD", editor);
    assert.equal(agreementCsv.status, 200);
    assert.match(agreementCsv.text, /"reference","child","child_code","sponsor"/);
    assert.ok(agreementCsv.text.includes('"USD","once","active"'));
    assert.ok(await dataSource.getRepository(AuditLog).existsBy({ action: "export", entity: "sponsorship" }));
  });

  test("dashboard and reports show sponsor metrics separately from donation cash totals", async () => {
    const report = await call("/admin/reports", { token: finance });
    assert.equal(report.status, 200);
    assert.ok(report.body.sponsors, "sponsor metrics are included");
    assert.ok(report.body.sponsors.sponsors.total >= 4);
    assert.ok(report.body.sponsors.sponsorships.total >= 4);

    const donationRows: { currency: string; total: string }[] = await dataSource.query(
      `SELECT currency, sum(amount_minor)::text AS total FROM donations WHERE status = 'succeeded' GROUP BY currency ORDER BY currency`,
    );
    const totals = Object.fromEntries((report.body.totals as { currency: string; total: string }[]).map((row) => [row.currency, row.total]));
    for (const row of donationRows) assert.equal(totals[row.currency], row.total, "cash totals count each confirmed gift once");

    const childRows: { currency: string; total: string }[] = await dataSource.query(
      `SELECT currency, sum(amount_minor)::text AS total FROM donations WHERE status = 'succeeded' AND student_id IS NOT NULL GROUP BY currency ORDER BY currency`,
    );
    const sponsorGifts = report.body.sponsors.sponsorshipGifts.byCurrency as { currency: string; amountMinor: number }[];
    for (const row of childRows) {
      assert.equal(sponsorGifts.find((item) => item.currency === row.currency)?.amountMinor, Number(row.total));
    }
    assert.ok(sponsorGifts.length <= (report.body.totals as unknown[]).length, "sponsor breakdown never inflates donation totals");

    const dashboard = await call("/admin/dashboard", { token: editor });
    assert.equal(dashboard.status, 200);
    assert.ok(dashboard.body.sponsorship);
    assert.ok(dashboard.body.sponsorship.sponsors.total >= 4);
    const viewerDashboard = await call("/admin/dashboard", { token: viewer });
    assert.equal(viewerDashboard.status, 200);
    assert.equal(viewerDashboard.body.sponsorship, null);

    assert.equal((await call("/admin/sponsors?page=1", { token: viewer })).status, 403);
    assert.equal((await call(`/admin/sponsors/${guestDonorId}`, { token: viewer })).status, 403);
    assert.equal((await call("/admin/sponsors", { method: "POST", token: finance, body: { name: "No Write", email: "nowrite@test.local" } })).status, 403);
    assert.equal((await call("/admin/sponsors/not-a-uuid", { token: editor })).status, 404);
  });
});

describe("deleting a child", () => {
  const save = <T extends object>(entity: new () => T, row: Partial<T>) => dataSource.getRepository(entity).save(row as T);
  let admin = "";

  before(async () => {
    await startApi();
    admin = await staff("admin", "admin-delete@test.local");
  });
  after(stopApi);

  test("a child with no money history is removed", async () => {
    const child = await save(Student, { code: "childdelete1", fullName: "Dina Child" });
    assert.equal((await call(`/admin/students/${child.id}`, { method: "DELETE", token: admin })).status, 204);
    assert.equal(await dataSource.getRepository(Student).existsBy({ id: child.id }), false);
  });

  test("a child with a sponsorship is kept, with a reason", async () => {
    const child = await save(Student, { code: "childdelete2", fullName: "Eric Child" });
    const donor = await save(Donor, { name: "Sam Sponsor", email: "sam-delete@test.local", locale: "en" });
    await save(Sponsorship, { reference: "SP-DELETE01", donorId: donor.id, studentId: child.id, amountMinor: 1000, currency: "USD", frequency: "monthly", status: "pending" });
    const refused = await call(`/admin/students/${child.id}`, { method: "DELETE", token: admin });
    assert.equal(refused.status, 400);
    assert.match(JSON.stringify(refused.body), /sponsorship on record/);
    assert.equal(await dataSource.getRepository(Student).existsBy({ id: child.id }), true);
  });
});

describe("late payments and reminders", () => {
  const save = <T extends object>(entity: new () => T, row: Partial<T>) => dataSource.getRepository(entity).save(row as T);
  const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
  let admin = "";
  let recent = "";
  let old = "";

  async function agreement(tag: string, dueDaysAgo: number): Promise<string> {
    const child = await save(Student, { code: `childlate${tag}`, fullName: `Late Child ${tag}` });
    const donor = await save(Donor, { name: `Late ${tag}`, email: `late-${tag}@test.local`, locale: "fr" });
    const row = await save(Sponsorship, { reference: `SP-LATE-${tag}`, donorId: donor.id, studentId: child.id, amountMinor: 3000, currency: "USD", frequency: "monthly", status: "active", nextPaymentAt: daysAgo(dueDaysAgo) });
    return row.id;
  }
  const statusOf = async (id: string) => (await call(`/admin/sponsorships/${id}`, { token: admin })).body.sponsorship.paymentStatus;
  const remind = (id: string) => call(`/admin/sponsorships/${id}/reminder`, { method: "POST", token: admin });
  const reminded = async (id: string) => (await dataSource.getRepository(Sponsorship).findOneByOrFail({ id })).lastReminderAt;

  before(async () => {
    await startApi();
    admin = await staff("admin", "admin-late@test.local");
    recent = await agreement("a", 30);
    old = await agreement("b", 120);
  });
  after(stopApi);

  test("past due starts after 90 days by default, and the limit can be changed", async () => {
    assert.equal(await statusOf(recent), "overdue");
    assert.equal(await statusOf(old), "past_due");
    const saved = await call("/admin/settings/sponsorship", { method: "PUT", token: admin, body: { pastDueAfterDays: 14, autoReminders: false } });
    assert.equal(saved.status, 204);
    assert.equal(await statusOf(recent), "past_due");
    await call("/admin/settings/sponsorship", { method: "PUT", token: admin, body: { pastDueAfterDays: 90, autoReminders: false } });
  });

  test("nothing is sent automatically until it is switched on", async () => {
    assert.equal(await sendAutomaticReminders(), 0);
    assert.equal(await reminded(old), null);
  });

  test("a reminder is sent once a day", async () => {
    assert.equal((await remind(recent)).status, 204);
    assert.ok(await reminded(recent));
    const again = await remind(recent);
    assert.equal(again.status, 400);
    assert.match(JSON.stringify(again.body), /last 24 hours/);
  });

  test("automatic reminders go once for each missed payment", async () => {
    await call("/admin/settings/sponsorship", { method: "PUT", token: admin, body: { pastDueAfterDays: 90, autoReminders: true } });
    assert.ok((await sendAutomaticReminders()) >= 1);
    assert.ok(await reminded(old));
    await dataSource.getRepository(Sponsorship).update(old, { lastReminderAt: daysAgo(3) });
    assert.equal(await sendAutomaticReminders(), 0);
    await call("/admin/settings/sponsorship", { method: "PUT", token: admin, body: { pastDueAfterDays: 90, autoReminders: false } });
  });
});
