import "./setup";
import { strict as assert } from "node:assert";
import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { after, before, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Donation, Donor, Notification, StaffNotification, Student } from "../src/entities";
import { call, INTERNAL, staff, startApi, stopApi } from "./helpers";

const MAIL_DIR = path.resolve(".mail-test");

/** The newest one-time token emailed to `to` (from the .eml previews). */
async function emailedToken(to: string): Promise<string> {
  const files = (await readdir(MAIL_DIR)).filter((name) => name.includes(to.replace(/[^a-z0-9@.]/gi, "_"))).sort();
  const raw = (await readFile(path.join(MAIL_DIR, files.at(-1)!), "utf8")).replace(/=\r?\n/g, "").replace(/=3D/g, "=");
  return raw.match(/token=([A-Za-z0-9_-]{20,})/)![1];
}

let editor: string;
let studentId: string;
const SPONSOR = "sponsor@test.local";

before(async () => {
  await rm(MAIL_DIR, { recursive: true, force: true });
  await startApi();
  editor = await staff("editor");
  await staff("finance");
  const student = await dataSource.getRepository(Student).save({ code: "abcdefgh23", fullName: "Test Child", consent: true, published: true });
  studentId = student.id;
  const donor = await dataSource.getRepository(Donor).save({ name: "Sam Sponsor", email: SPONSOR, locale: "en" });
  await dataSource.getRepository(Donation).insert({ reference: "CMP-TEST-1", donorId: donor.id, amountMinor: 10000, currency: "RWF", purpose: "student", studentId, method: "mtn_momo", status: "succeeded", provider: "simulator", locale: "en" });
});
after(stopApi);

async function sessionFor(email: string): Promise<string> {
  await call("/sponsor/login", { method: "POST", headers: INTERNAL, body: { email, locale: "en" } });
  const { body } = await call("/sponsor/session", { method: "POST", headers: INTERNAL, body: { token: await emailedToken(email) } });
  return body.token;
}

test("sign-up needs a confirmed email; then password sign-in works", async () => {
  const email = "new@test.local";
  const created = await call("/sponsor/register", { method: "POST", headers: INTERNAL, body: { name: "New Person", email, password: "long-enough-pw", locale: "fr" } });
  assert.equal(created.status, 201);
  const early = await call("/sponsor/password-login", { method: "POST", headers: INTERNAL, body: { email, password: "long-enough-pw" } });
  assert.equal(early.status, 403);
  const confirmed = await call("/sponsor/session", { method: "POST", headers: INTERNAL, body: { token: await emailedToken(email) } });
  assert.equal(confirmed.status, 200);
  const wrong = await call("/sponsor/password-login", { method: "POST", headers: INTERNAL, body: { email, password: "nope-nope-nope" } });
  assert.equal(wrong.status, 401);
  const ok = await call("/sponsor/password-login", { method: "POST", headers: INTERNAL, body: { email, password: "long-enough-pw" } });
  assert.equal(ok.status, 200);
  const me = await call("/sponsor/me", { headers: INTERNAL, token: ok.body.token });
  assert.equal(me.body.name, "New Person");
  assert.deepEqual(me.body.children, []);
  const again = await call("/sponsor/register", { method: "POST", headers: INTERNAL, body: { name: "Attacker", email, password: "attacker-password", locale: "en" } });
  assert.equal(again.status, 201, "same answer for an existing account");
  const stillOk = await call("/sponsor/password-login", { method: "POST", headers: INTERNAL, body: { email, password: "long-enough-pw" } });
  assert.equal(stillOk.status, 200, "an existing account's password is not replaced by a new sign-up");
});

test("password reset works once and ends other sessions", async () => {
  const old = await sessionFor(SPONSOR);
  await call("/sponsor/forgot", { method: "POST", headers: INTERNAL, body: { email: SPONSOR, locale: "en" } });
  const token = await emailedToken(SPONSOR);
  const reset = await call("/sponsor/reset", { method: "POST", headers: INTERNAL, body: { token, password: "brand-new-password" } });
  assert.equal(reset.status, 200);
  assert.equal((await call("/sponsor/reset", { method: "POST", headers: INTERNAL, body: { token, password: "another-password" } })).status, 400);
  assert.equal((await call("/sponsor/me", { headers: INTERNAL, token: old })).status, 401);
  assert.equal((await call("/sponsor/password-login", { method: "POST", headers: INTERNAL, body: { email: SPONSOR, password: "brand-new-password" } })).status, 200);
});

test("a sponsor writes to their child; staff get a bell notification and an email with a link", async () => {
  const token = await sessionFor(SPONSOR);
  const me = await call("/sponsor/me", { headers: INTERNAL, token });
  assert.equal(me.body.children[0].id, studentId);
  const sent = await call("/sponsor/letters", { method: "POST", headers: INTERNAL, token, body: { studentId, subject: "Hello", body: "We are praying for you this term.", locale: "en" } });
  assert.equal(sent.status, 201);

  const feed = await call("/admin/notifications", { token: editor });
  assert.equal(feed.body.unread, 1);
  assert.equal(feed.body.items[0].link, `/admin/letters/${sent.body.id}`);
  assert.equal(await dataSource.getRepository(StaffNotification).count(), 2, "editor and finance both look after sponsorship");
  const email = await dataSource.getRepository(Notification).findOneByOrFail({ kind: "staff-alert", recipient: "editor@test.local" });
  assert.match(String((email.payload as { text: string }).text), new RegExp(`/admin/letters/${sent.body.id}`));

  const opened = await call(`/admin/letters/${sent.body.id}`, { token: editor });
  assert.equal(opened.body.status, "read");
  assert.equal(opened.body.childName, "Test Child");
  assert.equal((await call("/admin/notifications", { token: editor })).body.unread, 0, "opening the letter clears its notification");

  assert.equal((await call(`/admin/letters/${sent.body.id}`, { method: "PATCH", token: editor, body: { status: "delivered" } })).status, 204);
  const after = await call("/sponsor/me", { headers: INTERNAL, token });
  assert.equal(after.body.children[0].letters[0].status, "delivered");
  assert.ok(await dataSource.getRepository(Notification).findOneBy({ dedupeKey: `letter-delivered:${sent.body.id}:email` }));
});

test("sponsors can only write to children they support, and only a few letters a day", async () => {
  const other = await dataSource.getRepository(Student).save({ code: "zzzzzzzz22", fullName: "Other Child" });
  const token = await sessionFor(SPONSOR);
  const denied = await call("/sponsor/letters", { method: "POST", headers: INTERNAL, token, body: { studentId: other.id, subject: "Hi", body: "Hello from far away friend.", locale: "en" } });
  assert.equal(denied.status, 403);
  const statuses: number[] = [];
  for (let i = 0; i < 5; i++) statuses.push((await call("/sponsor/letters", { method: "POST", headers: INTERNAL, token, body: { studentId, subject: `Note ${i}`, body: "Another short note for you.", locale: "en" } })).status);
  assert.equal(statuses.at(-1), 429);
  assert.equal((await call("/sponsor/letters", { method: "POST", headers: INTERNAL, body: { studentId, subject: "x", body: "no session here at all", locale: "en" } })).status, 401);
});

test("Google sign-in accepts only verified emails issued for our client", async () => {
  const { googleProfile } = await import("../src/modules/sponsorship/google");
  process.env.GOOGLE_CLIENT_ID = "our-client";
  process.env.GOOGLE_CLIENT_SECRET = "secret";
  const jwt = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`;
  const fake = (claims: object) => (async () => new Response(JSON.stringify({ id_token: jwt(claims) }))) as unknown as typeof fetch;
  const good = { iss: "https://accounts.google.com", aud: "our-client", sub: "123", email: "Pat@Example.com", email_verified: true, name: "Pat", exp: Date.now() / 1000 + 600 };
  assert.deepEqual(await googleProfile("code", "v".repeat(43), fake(good)), { sub: "123", email: "pat@example.com", name: "Pat" });
  await assert.rejects(googleProfile("code", "v".repeat(43), fake({ ...good, aud: "someone-else" })));
  await assert.rejects(googleProfile("code", "v".repeat(43), fake({ ...good, email_verified: false })));
  await assert.rejects(googleProfile("code", "v".repeat(43), fake({ ...good, exp: Date.now() / 1000 - 10 })));
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
});
