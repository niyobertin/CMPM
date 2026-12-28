import "./setup";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { call, signIn, staff, startApi, stopApi } from "./helpers";

/** Every email saved for `to`, newest last, with soft line breaks joined. */
async function emailsTo(to: string): Promise<string[]> {
  const dir = path.resolve(process.cwd(), process.env.MAIL_PREVIEW_DIR!);
  const suffix = `-${to.replace(/[^a-z0-9@.]/gi, "_")}.eml`;
  const names = (await readdir(dir)).filter((name) => name.endsWith(suffix)).sort();
  return Promise.all(names.map(async (name) => (await readFile(path.join(dir, name), "utf8")).replace(/=\r?\n/g, "").replace(/=3D/g, "=")));
}

const invite = (token: string, email: string, password = "") => call("/admin/users", { method: "POST", token, body: { name: "New Person", email, role: "editor", password } });
const forgot = (email: string) => call("/auth/forgot-password", { method: "POST", body: { email } });
const settle = () => new Promise((resolve) => setTimeout(resolve, 500));

describe("staff accounts: invitation, removal and forgotten passwords", () => {
  let admin = "";
  before(async () => {
    await startApi();
    admin = await staff("admin", "boss@test.local");
  });
  after(stopApi);

  test("emails a generated password, which can be kept at first sign-in", async () => {
    const email = `invite-${Date.now()}@test.local`;
    const created = await invite(admin, email);
    assert.equal(created.status, 201, JSON.stringify(created.body));
    assert.equal(created.body.invited, true);
    const password = /^Password: (\S+)$/m.exec((await emailsTo(email))[0])![1];
    const session = await signIn(email, password);
    assert.equal(session.body.user.passwordTemporary, true);
    assert.equal((await call("/auth/password/keep", { method: "POST", token: session.body.token })).status, 204);
    assert.equal((await call("/auth/me", { token: session.body.token })).body.passwordTemporary, false);
  });

  test("a removed account can't sign in, is not listed, and can be added again", async () => {
    const email = `gone-${Date.now()}@test.local`;
    const { body } = await invite(admin, email, "First-password-1");
    const token = (await signIn(email, "First-password-1")).body.token;
    assert.equal((await call(`/admin/users/${body.id}`, { method: "DELETE", token: admin })).status, 204);
    assert.equal((await call("/auth/me", { token })).status, 401);
    assert.equal((await signIn(email, "First-password-1")).status, 401);
    const list = await call("/admin/users", { token: admin });
    assert.equal(list.body.some((user: { email: string }) => user.email === email), false);
    assert.equal((await invite(admin, email, "Second-password-2")).body.id, body.id);
    assert.equal((await signIn(email, "Second-password-2")).status, 200);
  });

  test("administrators can't remove themselves", async () => {
    const self = (await call("/auth/me", { token: admin })).body.id;
    assert.equal((await call(`/admin/users/${self}`, { method: "DELETE", token: admin })).status, 400);
  });

  test("sends a reset link only to an existing account, answering the same either way; the link works once", async () => {
    const email = `forgot-${Date.now()}@test.local`;
    await invite(admin, email, "First-password-1");
    assert.equal((await forgot("nobody@test.local")).status, 204);
    assert.equal((await forgot(email)).status, 204);
    await settle();
    assert.equal((await emailsTo("nobody@test.local")).length, 0);
    const token = /reset-password\?token=([\w-]+)/.exec((await emailsTo(email)).at(-1)!)![1];
    const reset = () => call("/auth/reset-password", { method: "POST", body: { token, password: "Brand-new-password" } });
    assert.equal((await reset()).status, 204);
    assert.equal((await reset()).status, 400);
    assert.equal((await signIn(email, "First-password-1")).status, 401);
    assert.equal((await signIn(email, "Brand-new-password")).body.user.passwordTemporary, false);
  });
});
