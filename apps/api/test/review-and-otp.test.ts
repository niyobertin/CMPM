import "./setup";
import { strict as assert } from "node:assert";
import { after, before, describe, test } from "node:test";
import { hashPassword } from "../src/auth/password";
import { dataSource } from "../src/data-source";
import { Donation, Notification, Sponsorship, StaffOtp, Student, User } from "../src/entities";
import { call, emailedCode, INTERNAL, PASSWORD, staff, startApi, stopApi, validDonation } from "./helpers";

const student = (code: string, extra: Partial<Student> = {}) =>
  dataSource.getRepository(Student).save({ code, fullName: "Grace Uwase", consent: true, published: true, goalMinor: 1000, dateOfBirth: "2015-06-01", school: "Secret School", ...extra });

/** A sponsorship payment waiting for review, made through the public endpoint. */
async function pendingGift(studentId: string, email: string) {
  const made = await call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, purpose: "student", studentId, email, locale: "en" } });
  assert.equal(made.status, 201, JSON.stringify(made.body));
  return dataSource.getRepository(Donation).findOneByOrFail({ reference: made.body.reference });
}

const mails = (donationId: string) => dataSource.getRepository(Notification).createQueryBuilder("n").where("n.dedupe_key LIKE :key", { key: `donation:${donationId}:%:email` }).getMany();

describe("staff sign-in codes", () => {
  before(startApi);
  after(stopApi);

  const login = async (email: string) => {
    await dataSource.getRepository(User).insert({ email, name: "Staff", role: "admin", passwordHash: await hashPassword(PASSWORD) });
    return (await call("/auth/login", { method: "POST", body: { email, password: PASSWORD } })).body;
  };
  const verify = (challenge: string, code: string) => call("/auth/verify-otp", { method: "POST", body: { challenge, code } });
  const wrong = (code: string) => (code === "000000" ? "111111" : "000000");

  test("the password alone gives no session; the right code works once", async () => {
    const first = await login("one@test.local");
    assert.equal(first.otpRequired, true);
    assert.equal(first.token, undefined);
    assert.equal((await call("/admin/dashboard", { token: first.challenge })).status, 401);
    const code = await emailedCode("one@test.local");
    const [row] = await dataSource.getRepository(StaffOtp).find();
    assert.ok(!row.codeHash.includes(code));
    assert.equal((await verify(first.challenge, wrong(code))).status, 400);
    const ok = await verify(first.challenge, code);
    assert.equal(ok.status, 200);
    assert.equal((await call("/admin/dashboard", { token: ok.body.token })).status, 200);
    assert.equal((await verify(first.challenge, code)).status, 401, "a code can't be reused");
  });

  test("expired codes and too many guesses are refused; resend has a cooldown", async () => {
    const expired = await login("two@test.local");
    const code = await emailedCode("two@test.local");
    await dataSource.query("UPDATE staff_otps SET expires_at = now() - interval '1 minute' WHERE used_at IS NULL");
    assert.equal((await verify(expired.challenge, code)).status, 401);

    const guessed = await login("three@test.local");
    const real = await emailedCode("three@test.local");
    assert.equal((await call("/auth/resend-otp", { method: "POST", body: { challenge: guessed.challenge } })).status, 429);
    for (let i = 0; i < 5; i += 1) assert.equal((await verify(guessed.challenge, wrong(real))).status, 400);
    assert.equal((await verify(guessed.challenge, real)).status, 401, "locked after five wrong codes");
  });
});

describe("payment review and availability", () => {
  let finance: string;
  let editor: string;

  before(async () => {
    await startApi();
    finance = await staff("finance");
    editor = await staff("editor");
  });
  after(stopApi);

  const review = (id: string, body: object, token = finance) => call(`/admin/donations/${id}/review`, { method: "POST", token, body });

  test("public data hides private fields and a submitted payment is pending with one email", async () => {
    const child = await student("abcdefgh23");
    const list = await call("/students");
    const card = list.body.find((s: { id: string }) => s.id === child.id);
    assert.equal(card.fullName, "Grace Uwase");
    assert.ok(card.age >= 10);
    const json = JSON.stringify([card, (await call(`/students/${child.code}`)).body]);
    for (const secret of ["2015-06-01", "Secret School", "dateOfBirth"]) assert.ok(!json.includes(secret), secret);

    const gift = await pendingGift(child.id, "pay@test.local");
    assert.equal(gift.status, "pending");
    assert.deepEqual((await mails(gift.id)).map((n) => n.kind), ["payment_submitted"]);
    const rows = await call("/admin/donations?scope=sponsorship&status=pending", { token: finance });
    assert.equal(rows.body[0].student.fullName, "Grace Uwase");
  });

  test("approving twice at once counts and emails once", async () => {
    const child = await student("bbbbbbbb23", { goalMinor: 500 });
    const gift = await pendingGift(child.id, "approve@test.local");
    assert.equal((await review(gift.id, { decision: "approve" }, editor)).status, 403);
    const results = await Promise.all([review(gift.id, { decision: "approve" }), review(gift.id, { decision: "approve" })]);
    assert.deepEqual(results.map((r) => r.status), [200, 200]);
    assert.deepEqual(results.map((r) => r.body.changed).sort(), [false, true]);
    const saved = await dataSource.getRepository(Donation).findOneByOrFail({ id: gift.id });
    assert.ok(saved.reviewedBy && saved.reviewedAt);
    const sent = await mails(gift.id);
    assert.equal(sent.filter((n) => String(n.payload.subject).includes("approved")).length, 1);
    assert.equal(sent.filter((n) => n.kind === "donation_receipt").length, 1);
    assert.equal(await dataSource.getRepository(Sponsorship).countBy({ studentId: child.id, status: "active" }), 1);
    assert.equal((await review(gift.id, { decision: "reject", reason: "Too late" })).status, 409);

    // Fully sponsored: gone from the waiting list and closed to newcomers, still open to its sponsor.
    assert.ok(!(await call("/students")).body.some((s: { id: string }) => s.id === child.id));
    const post = (email: string) => call("/donations", { method: "POST", headers: INTERNAL, body: { ...validDonation, purpose: "student", studentId: child.id, email, locale: "en" } });
    assert.equal((await post("someone-else@test.local")).status, 400);
    assert.equal((await post("approve@test.local")).status, 201);
  });

  test("rejecting needs a reason, excludes the money and tells the sponsor", async () => {
    const child = await student("cccccccc23");
    const gift = await pendingGift(child.id, "reject@test.local");
    assert.equal((await review(gift.id, { decision: "reject", reason: " " })).status, 400);
    assert.equal((await review(gift.id, { decision: "reject", reason: "No money arrived" })).status, 200);
    const rejected = await call("/admin/donations?status=rejected", { token: finance });
    assert.equal(rejected.body[0].rejectionReason, "No money arrived");
    assert.equal((await call("/admin/donations?status=failed", { token: finance })).body.length, 0);
    const mail = (await mails(gift.id)).find((n) => n.kind === "payment_rejected");
    assert.match(String(mail?.payload.text), /No money arrived/);

    await call("/sponsor/login", { method: "POST", headers: INTERNAL, body: { email: "reject@test.local", locale: "en" } });
    const session = await sponsorSession("reject@test.local");
    const me = await call("/sponsor/me", { headers: INTERNAL, token: session });
    assert.equal(me.body.gifts[0].status, "rejected");
    assert.equal(me.body.gifts[0].rejectionReason, "No money arrived");
    assert.equal(me.body.gifts[0].forChild, "Grace Uwase");
    assert.deepEqual(me.body.totals, []);
    assert.deepEqual(me.body.children, []);
    assert.equal((await call("/admin/donations", { token: session })).status, 401);
    assert.equal((await review(gift.id, { decision: "approve" }, session)).status, 401);
  });

  test("a new child without consent is never public", async () => {
    const made = await call("/admin/students", { method: "POST", token: editor, body: { fullName: "No Consent", monthlyAmountUsd: 10, published: true, consent: false } });
    assert.equal(made.body.published, false);
  });
});

/** Signs a sponsor in through the emailed link. */
async function sponsorSession(email: string): Promise<string> {
  const { readdir, readFile } = await import("node:fs/promises");
  const dir = process.env.MAIL_PREVIEW_DIR!;
  for (const name of (await readdir(dir)).filter((n) => n.endsWith(`-${email}.eml`)).sort().reverse()) {
    const raw = (await readFile(`${dir}/${name}`, "utf8")).replace(/=\r?\n/g, "").replace(/=3D/g, "=");
    const token = /token=([A-Za-z0-9_-]{20,})/.exec(raw)?.[1];
    if (token) return (await call("/sponsor/session", { method: "POST", headers: INTERNAL, body: { token } })).body.token;
  }
  throw new Error("No sign-in link");
}
