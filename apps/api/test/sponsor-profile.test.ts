import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { hashPassword } from "../src/auth/password";
import { dataSource } from "../src/data-source";
import { SponsorAccount } from "../src/entities";
import { call, INTERNAL, PASSWORD, staff, startApi, stopApi } from "./helpers";

const EMAIL = "sponsor@test.local";
const NEW_PASSWORD = "Another-Horse-42";

async function signIn(password = PASSWORD): Promise<{ status: number; token?: string }> {
  const { status, body } = await call("/sponsor/password-login", { method: "POST", headers: INTERNAL, body: { email: EMAIL, password } });
  return { status, token: body?.token };
}

const me = (token: string) => call("/sponsor/me", { token, headers: INTERNAL });

describe("sponsor profile", () => {
  before(async () => {
    await startApi();
    await dataSource.getRepository(SponsorAccount).insert({ email: EMAIL, name: "First Name", passwordHash: await hashPassword(PASSWORD), emailVerifiedAt: new Date() });
  });
  after(stopApi);

  test("shows account facts and saves name and language", async () => {
    const { token } = await signIn();
    const before = await me(token!);
    assert.equal(before.body.account.hasPassword, true);
    assert.equal(before.body.account.locale, "en");
    const saved = await call("/sponsor/profile", { method: "PATCH", token, headers: INTERNAL, body: { name: "New Name", locale: "rw" } });
    assert.equal(saved.status, 200);
    const after = await me(token!);
    assert.equal(after.body.name, "New Name");
    assert.equal(after.body.account.locale, "rw");
  });

  test("rejects an unknown language and a short name", async () => {
    const { token } = await signIn();
    const bad = await call("/sponsor/profile", { method: "PATCH", token, headers: INTERNAL, body: { name: "X", locale: "de" } });
    assert.equal(bad.status, 400);
  });

  test("changes the password only with the current one, and signs out other sessions", async () => {
    const { token: other } = await signIn();
    const { token: current } = await signIn();
    const wrong = await call("/sponsor/password", { method: "POST", token: current, headers: INTERNAL, body: { current: "wrong", password: NEW_PASSWORD } });
    assert.equal(wrong.status, 400);
    const changed = await call("/sponsor/password", { method: "POST", token: current, headers: INTERNAL, body: { current: PASSWORD, password: NEW_PASSWORD } });
    assert.equal(changed.status, 200);
    assert.equal((await me(current!)).status, 200);
    assert.equal((await me(other!)).status, 401);
    assert.equal((await signIn()).status, 401);
    assert.equal((await signIn(NEW_PASSWORD)).status, 200);
  });

  test("needs a session", async () => {
    const anonymous = await call("/sponsor/profile", { method: "PATCH", headers: INTERNAL, body: { name: "Someone", locale: "en" } });
    assert.equal(anonymous.status, 401);
  });

  test("lists sponsor accounts for staff who manage sponsorship only", async () => {
    const editor = await staff("editor");
    const { status, body } = await call("/admin/sponsors", { token: editor });
    assert.equal(status, 200);
    const row = body.find((s: { email: string }) => s.email === EMAIL);
    assert.equal(row.verified, true);
    assert.equal(row.gifts, 0);
    assert.deepEqual(row.given, []);
    const viewer = await staff("viewer");
    assert.equal((await call("/admin/sponsors", { token: viewer })).status, 403);
  });
});
