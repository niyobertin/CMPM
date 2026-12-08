import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { call, PASSWORD, staff, startApi, stopApi } from "./helpers";

describe("staff sign-in and permissions", () => {
  before(startApi);
  after(stopApi);

  test("signs in with the right password and rejects a wrong one", async () => {
    const token = await staff("admin");
    assert.ok(token.length > 20);
    const wrong = await call("/auth/login", { method: "POST", body: { email: "admin@test.local", password: "nope" } });
    assert.equal(wrong.status, 401);
  });

  test("locks an email after 5 failed attempts", async () => {
    await staff("editor", "locked@test.local");
    for (let i = 0; i < 5; i += 1) await call("/auth/login", { method: "POST", body: { email: "locked@test.local", password: "wrong" } });
    const locked = await call("/auth/login", { method: "POST", body: { email: "locked@test.local", password: PASSWORD } });
    assert.equal(locked.status, 429);
  });

  test("protects staff routes and checks roles on the server", async () => {
    assert.equal((await call("/admin/dashboard")).status, 401);
    const viewer = await staff("viewer");
    assert.equal((await call("/admin/users", { token: viewer })).status, 403);
    assert.equal((await call("/admin/content/news", { token: viewer })).status, 200);
    const finance = await staff("finance");
    assert.equal((await call("/admin/donations", { token: finance })).status, 200);
    assert.equal((await call("/admin/settings/impact", { method: "PUT", token: finance, body: {} })).status, 403);
  });

  test("keeps at least one active administrator", async () => {
    const admin = await staff("admin", "second-admin@test.local");
    const { body: users } = await call("/admin/users", { token: admin });
    const first = users.find((u: { email: string }) => u.email === "admin@test.local");
    const demote = await call(`/admin/users/${first.id}`, { method: "PATCH", token: admin, body: { role: "editor" } });
    assert.equal(demote.status, 204); // another admin (this one) remains
    const self = users.find((u: { email: string }) => u.email === "second-admin@test.local");
    const selfChange = await call(`/admin/users/${self.id}`, { method: "PATCH", token: admin, body: { active: false } });
    assert.equal(selfChange.status, 400);
  });
});
