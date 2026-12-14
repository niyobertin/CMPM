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

  test("an administrator can edit a colleague's name, email and password", async () => {
    const admin = await staff("admin", "editor-admin@test.local");
    await staff("editor", "colleague@test.local");
    await staff("editor", "taken@test.local");
    const { body: users } = await call("/admin/users", { token: admin });
    const id = users.find((u: { email: string }) => u.email === "colleague@test.local").id;
    const patch = (body: object) => call(`/admin/users/${id}`, { method: "PATCH", token: admin, body });

    assert.equal((await patch({ email: "taken@test.local" })).status, 400); // already used
    assert.equal((await patch({ name: "New Name", email: "renamed@test.local", password: "short" })).status, 400);
    assert.equal((await patch({ name: "New Name", email: "renamed@test.local", password: "A-brand-new-password-1" })).status, 204);

    const login = (email: string, password: string) => call("/auth/login", { method: "POST", body: { email, password } });
    assert.equal((await login("colleague@test.local", PASSWORD)).status, 401); // old email is gone
    assert.equal((await login("renamed@test.local", PASSWORD)).status, 401); // old password is gone
    assert.equal((await login("renamed@test.local", "A-brand-new-password-1")).status, 200);

    const self = users.find((u: { email: string }) => u.email === "editor-admin@test.local");
    const own = await call(`/admin/users/${self.id}`, { method: "PATCH", token: admin, body: { name: "Me Renamed" } });
    assert.equal(own.status, 204); // your own name is fine
    const ownPassword = await call(`/admin/users/${self.id}`, { method: "PATCH", token: admin, body: { password: "Another-password-123" } });
    assert.equal(ownPassword.status, 400); // your own password goes through My account
  });

  test("staff update their own profile, and need their password to change their email", async () => {
    const token = await staff("editor", "profile-owner@test.local");
    const patch = (body: object) => call("/auth/me", { method: "PATCH", token, body });
    const base = { name: "Profile Owner", email: "profile-owner@test.local" };

    const saved = await patch({ ...base, name: "Renamed Owner", phone: "0788 000 000", jobTitle: "Field officer" });
    assert.equal(saved.status, 200);
    const me = await call("/auth/me", { token });
    assert.deepEqual([me.body.name, me.body.phone, me.body.jobTitle], ["Renamed Owner", "0788 000 000", "Field officer"]);

    assert.equal((await patch({ ...base, email: "moved@test.local" })).status, 400); // no password
    assert.equal((await patch({ ...base, email: "moved@test.local", current: "wrong-password" })).status, 400);
    assert.equal((await patch({ ...base, email: "admin@test.local", current: PASSWORD })).status, 400); // taken
    assert.equal((await patch({ ...base, email: "moved@test.local", current: PASSWORD })).status, 200);
    assert.equal((await call("/auth/login", { method: "POST", body: { email: "moved@test.local", password: PASSWORD } })).status, 200);

    const cleared = await call("/auth/me", { method: "PATCH", token, body: { name: "Renamed Owner", email: "moved@test.local", phone: "", jobTitle: "" } });
    assert.equal(cleared.status, 200);
    assert.equal((await call("/auth/me", { token })).body.phone, null);
    const role = await call("/auth/me", { method: "PATCH", token, body: { name: "Renamed Owner", email: "moved@test.local", role: "admin" } });
    assert.equal((await call("/auth/me", { token })).body.role, "editor"); // role can't be self-assigned
    assert.equal(role.status, 200);
  });
});
