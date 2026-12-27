import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Session, SponsorToken } from "../src/entities";
import { ensureVerifiedAccount, startSession } from "../src/modules/sponsorship/sponsor-auth.service";
import { call, INTERNAL, staff, startApi, stopApi } from "./helpers";

describe("30-minute inactivity logout", () => {
  before(startApi);
  after(stopApi);
  const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

  test("a staff session ends when unused for 30 minutes, and use keeps it open", async () => {
    const token = await staff("admin", "admin-idle@test.local");
    const sessions = dataSource.getRepository(Session);
    const age = (minutes: number) => sessions.createQueryBuilder().update().set({ lastSeenAt: minutesAgo(minutes) }).where("user_id IN (SELECT id FROM users WHERE email = 'admin-idle@test.local')").execute();
    await age(29);
    assert.equal((await call("/auth/me", { token })).status, 200);
    const [used] = await sessions.find({ where: { user: { email: "admin-idle@test.local" } } });
    assert.ok(used.lastSeenAt > minutesAgo(1), "using the session refreshes it");
    await age(31);
    assert.equal((await call("/auth/me", { token })).status, 401);
  });

  test("a sponsor session ends the same way", async () => {
    await ensureVerifiedAccount("idle-sponsor@test.local", "Idle Sponsor");
    const { token } = await startSession("idle-sponsor@test.local");
    assert.equal((await call("/sponsor/me", { headers: INTERNAL, token })).status, 200);
    await dataSource.getRepository(SponsorToken).update({ email: "idle-sponsor@test.local" }, { lastSeenAt: minutesAgo(31) });
    assert.equal((await call("/sponsor/me", { headers: INTERNAL, token })).status, 401);
  });
});
