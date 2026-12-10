import "./setup";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { SponsorAccount, SponsorToken } from "../src/entities";
import { ageFrom } from "../src/modules/sponsorship/sponsorship.routes";
import { hashToken } from "../src/modules/sponsorship/sponsor-auth.service";
import { call, INTERNAL, rawPost, startApi, stopApi } from "./helpers";

/** A verified account (optionally without a password, like a Google sign-up) and a live session for it. */
async function sponsorSession(email: string): Promise<string> {
  await dataSource.getRepository(SponsorAccount).insert({ email, name: "Valid Name", emailVerifiedAt: new Date() });
  const token = randomBytes(32).toString("base64url");
  await dataSource.getRepository(SponsorToken).insert({ id: hashToken(token), email, kind: "session", expiresAt: new Date(Date.now() + 3_600_000) });
  return token;
}

const patchProfile = (token: string, body: unknown, ip?: string) =>
  call("/sponsor/profile", { method: "PATCH", token, body, headers: { ...INTERNAL, ...(ip ? { "X-Client-IP": ip } : {}) } });
const setPassword = (token: string, body: unknown) => call("/sponsor/password", { method: "POST", token, body, headers: INTERNAL });

describe("sponsor endpoints validate every input", () => {
  let token = "";
  before(async () => {
    await startApi();
    token = await sponsorSession("google-only@test.local");
  });
  after(stopApi);

  test("profile: rejects missing, wrong-type, blank, too long and control-character names, and unknown languages", async () => {
    const cases: [unknown, string[]][] = [
      [{}, ["name", "locale"]],
      [{ name: 42, locale: "en" }, ["name"]],
      [{ name: "   ", locale: "en" }, ["name"]],
      [{ name: "x".repeat(121), locale: "en" }, ["name"]],
      [{ name: "Bad\u0007Name", locale: "en" }, ["name"]],
      [{ name: "Zero​Width", locale: "en" }, ["name"]],
      [{ name: "Valid Name", locale: "de" }, ["locale"]],
      ["not an object", []],
      [["an", "array"], []],
      [null, []],
    ];
    for (const [body, fields] of cases) {
      const { status, body: answer } = await patchProfile(token, body);
      assert.equal(status, 400, `expected 400 for ${JSON.stringify(body)}`);
      for (const field of fields) assert.ok(answer.fields?.[field], `expected a "${field}" error for ${JSON.stringify(body)}`);
    }
  });

  test("profile: accepts accented names, and never lets the email or other fields change", async () => {
    const saved = await patchProfile(token, { name: "  Jean-Claude Uwimana Ngarambe  ", locale: "fr", email: "attacker@test.local", passwordHash: "x" });
    assert.equal(saved.status, 200);
    const me = await call("/sponsor/me", { token, headers: INTERNAL });
    assert.equal(me.body.email, "google-only@test.local");
    assert.equal(me.body.name, "Jean-Claude Uwimana Ngarambe");
    assert.equal(me.body.account.locale, "fr");
    assert.equal(me.body.account.hasPassword, false);
  });

  test("password: rejects a missing, short or overlong new password", async () => {
    for (const body of [{}, { password: "short" }, { password: "x".repeat(201) }, { password: 1234567890123 }]) {
      const { status, body: answer } = await setPassword(token, body);
      assert.equal(status, 400, `expected 400 for ${JSON.stringify(body)}`);
      assert.ok(answer.fields?.password);
    }
  });

  test("password: an account without one (Google or email link) can add one without a current password", async () => {
    assert.equal((await setPassword(token, { password: "Brand-New-Pass-1" })).status, 200);
    const me = await call("/sponsor/me", { token, headers: INTERNAL });
    assert.equal(me.body.account.hasPassword, true);
    assert.equal((await setPassword(token, { password: "Another-New-Pass-2" })).status, 400, "now the current password is required");
  });

  test("profile: is rate limited per visitor", async () => {
    const ip = "test-profile-limit";
    const statuses = [];
    for (let i = 0; i < 21; i += 1) statuses.push((await patchProfile(token, { name: "Valid Name", locale: "en" }, ip)).status);
    assert.equal(statuses.at(-1), 429);
  });

  test("sponsor routes refuse calls without the website's internal key or a session", async () => {
    assert.equal((await call("/sponsor/profile", { method: "PATCH", token, body: { name: "Valid Name", locale: "en" } })).status, 403);
    assert.equal((await call("/sponsor/me", { headers: INTERNAL })).status, 401);
    assert.equal((await call("/sponsor/me", { token: "not-a-real-session-token", headers: INTERNAL })).status, 401);
  });

  test("any endpoint: malformed or oversized JSON is a 400/413, never a server error", async () => {
    const bad = await rawPost("/contact", "{not json");
    assert.equal(bad.status, 400);
    const huge = await rawPost("/contact", JSON.stringify({ message: "x".repeat(1_100_000) }));
    assert.equal(huge.status, 413);
  });

  test("public child page: malformed codes are not found", async () => {
    for (const code of ["ab", "UPPERCASE1", "has space", "x".repeat(21), "drop%3Btable"]) {
      assert.equal((await call(`/students/${encodeURIComponent(code)}`)).status, 404, code);
    }
  });

  test("age: hides unknown or impossible birth years", () => {
    assert.equal(ageFrom(2015, 2026), 11);
    assert.equal(ageFrom(null, 2026), null);
    assert.equal(ageFrom(2030, 2026), null);
    assert.equal(ageFrom(1980, 2026), null);
  });
});
