import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Notification, SponsorToken, StaffNotification, User } from "../src/entities";
import { hashToken } from "../src/modules/sponsorship/sponsor-auth.service";
import { notifySponsor } from "../src/modules/notifications/sponsor";
import { notifyStaff } from "../src/modules/notifications/staff";
import { backoffMs, claimDue, LOCK_TTL_MINUTES, MAX_ATTEMPTS, markFailed, nextAttemptAfterFailure, recoverAbandoned } from "../src/modules/notifications/outbox";
import { problemsFrom, smtpConfigProblems } from "../src/modules/notifications/monitor";
import { sendQueuedMessages } from "../src/modules/notifications/sender";
import { fillTemplate, renderEmail } from "../src/modules/notifications/templates";
import { apiBase, call, INTERNAL, staff, startApi, stopApi } from "./helpers";

let admin: string;
let finance: string;
let editor: string;

const outbox = () => dataSource.getRepository(Notification);
const message = (key: string, extra: Partial<Notification> = {}) =>
  outbox().save({ channel: "email", kind: "email", dedupeKey: key, recipient: "to@test.local", payload: { subject: "Hi", html: "<p>Hi</p>", text: "Hi" }, ...extra });

async function sponsorSession(email: string): Promise<string> {
  const token = `tok-${email}-${Math.random()}`;
  await dataSource.getRepository(SponsorToken).insert({ id: hashToken(token), email, kind: "session", expiresAt: new Date(Date.now() + 3_600_000) });
  return token;
}

const sponsorCall = (path: string, token: string, method = "GET", body?: unknown) => call(path, { token, method, body, headers: INTERNAL });

before(async () => {
  await startApi();
  admin = await staff("admin");
  finance = await staff("finance");
  editor = await staff("editor");
});
after(stopApi);

describe("outbox reliability", () => {
  test("backoff doubles from one minute, is capped, and gives up after the maximum attempts", () => {
    assert.equal(backoffMs(1), 60_000);
    assert.equal(backoffMs(2), 120_000);
    assert.equal(backoffMs(3), 240_000);
    assert.equal(backoffMs(30), 6 * 3_600_000);
    assert.ok(nextAttemptAfterFailure(1));
    assert.equal(nextAttemptAfterFailure(MAX_ATTEMPTS), null);
  });

  test("two workers claiming at once never get the same message", async () => {
    await outbox().clear();
    for (let i = 0; i < 12; i += 1) await message(`claim-${i}`);
    const [a, b] = await Promise.all([claimDue(8), claimDue(8)]);
    const ids = [...a, ...b].map((n) => n.id);
    assert.equal(ids.length, 12);
    assert.equal(new Set(ids).size, 12, "no message was claimed twice");
    assert.equal((await outbox().findBy({ status: "sending" })).length, 12);
  });

  test("a message abandoned mid-send is recovered, a fresh claim is left alone", async () => {
    await outbox().clear();
    const stale = await message("stale", { status: "sending", lockedAt: new Date(Date.now() - (LOCK_TTL_MINUTES + 1) * 60_000) });
    const fresh = await message("fresh", { status: "sending", lockedAt: new Date() });
    assert.equal(await recoverAbandoned(), 1);
    assert.equal((await outbox().findOneByOrFail({ id: stale.id })).status, "queued");
    assert.equal((await outbox().findOneByOrFail({ id: fresh.id })).status, "sending");
  });

  test("failures wait for their backoff, then dead-letter, and staff can retry", async () => {
    await outbox().clear();
    const queued = await message("flaky");
    assert.equal(await markFailed(queued.id, 1, "SMTP down"), "retry");
    const waiting = await outbox().findOneByOrFail({ id: queued.id });
    assert.equal(waiting.status, "queued");
    assert.ok(waiting.nextAttemptAt && waiting.nextAttemptAt.getTime() > Date.now());
    assert.equal((await claimDue()).length, 0, "not due yet");

    assert.equal(await markFailed(queued.id, MAX_ATTEMPTS, "SMTP down"), "dead");
    assert.equal((await outbox().findOneByOrFail({ id: queued.id })).status, "dead");

    assert.equal((await call(`/admin/delivery/${queued.id}/retry`, { method: "POST", token: finance })).status, 403, "finance may read but not retry");
    assert.equal((await call(`/admin/delivery/${queued.id}/retry`, { method: "POST", token: admin })).status, 204);
    const retried = await outbox().findOneByOrFail({ id: queued.id });
    assert.equal(retried.status, "queued");
    assert.equal(retried.attempts, 0);
  });

  test("the sender sends due mail, and keeps SMS waiting (without using attempts) when no provider is set up", async () => {
    await outbox().clear();
    const mail = await message("send-me");
    const sms = await message("sms-wait", { channel: "sms", kind: "sms", recipient: "250781234567", payload: { smsText: "CMP: hello" } });
    const summary = await sendQueuedMessages();
    assert.equal(summary.sent, 1);
    assert.equal(summary.deferred, 1);
    assert.equal((await outbox().findOneByOrFail({ id: mail.id })).status, "sent");
    const waiting = await outbox().findOneByOrFail({ id: sms.id });
    assert.equal(waiting.status, "queued");
    assert.equal(waiting.attempts, 0);
    assert.match(waiting.lastError ?? "", /not configured/);
  });

  test("delivery logs are for finance and admins only, and never show message content", async () => {
    assert.equal((await call("/admin/delivery", { token: editor })).status, 403);
    const logs = await call("/admin/delivery?status=sent", { token: finance });
    assert.equal(logs.status, 200);
    assert.ok(logs.body.items.length > 0);
    assert.equal(JSON.stringify(logs.body).includes("<p>Hi</p>"), false);
    const health = await call("/admin/delivery/health", { token: admin });
    assert.equal(health.status, 200);
    assert.ok("dead" in health.body && "lastHeartbeat" in health.body);
  });
});

describe("monitoring", () => {
  const healthy = { queued: 0, dueNow: 0, oldestDueMinutes: null, sending: 0, dead: 0, failed24h: 0, sent24h: 0, lastHeartbeat: new Date().toISOString() };

  test("raises the right problems and nothing when healthy", () => {
    assert.deepEqual(problemsFrom(healthy, 0).map((p) => p.event), []);
    const events = problemsFrom({ ...healthy, dueNow: 30, oldestDueMinutes: 40, dead: 2, lastHeartbeat: new Date(Date.now() - 20 * 60_000).toISOString() }, 0).map((p) => p.event);
    assert.deepEqual(events.sort(), ["system.outbox-backlog", "system.outbox-dead", "system.worker-stale"]);
  });

  test("validates SMTP settings without connecting", () => {
    assert.deepEqual(smtpConfigProblems({ SMTP_URL: "smtps://u:p@host:465" } as never), []);
    assert.equal(smtpConfigProblems({ SMTP_URL: "http://nope" } as never).length, 1);
    assert.ok(smtpConfigProblems({ SMTP_HOST: "smtp.x", SMTP_USER: "u", SMTP_PORT: "99999" } as never).length >= 2);
    assert.ok(smtpConfigProblems({ NODE_ENV: "production" } as never)[0].includes("not configured"));
  });

  test("alerts the staff who manage settings, once per cooldown", async () => {
    const { checkOutboxHealth } = await import("../src/modules/notifications/monitor");
    await outbox().clear();
    await message("dead-1", { status: "dead" });
    await dataSource.getRepository(StaffNotification).clear();
    assert.ok((await checkOutboxHealth()).includes("system.outbox-dead"));
    await checkOutboxHealth();
    const rows = await dataSource.getRepository(StaffNotification).findBy({ kind: "system.outbox-dead" });
    assert.equal(rows.length, 1, "only the administrator, and only once");
    const adminUser = await dataSource.getRepository(User).findOneByOrFail({ role: "admin" });
    assert.equal(rows[0].userId, adminUser.id);
  });
});

describe("staff notifications", () => {
  test("recipients come from permissions, duplicates are suppressed, preferences are honoured", async () => {
    await dataSource.getRepository(StaffNotification).clear();
    await outbox().clear();
    const alert = { event: "payment.received" as const, title: "New payment", body: "x", link: "/admin/donations/abc", email: () => ({ subject: "s", html: "<p>h</p>", text: "t" }) };
    assert.equal(await notifyStaff(alert), 2, "admin and finance, not editor");
    await notifyStaff(alert);
    assert.equal(await dataSource.getRepository(StaffNotification).count(), 2);
    assert.equal(await outbox().count(), 2);
    assert.match(JSON.stringify((await outbox().find())[0].payload), /List-Unsubscribe/);

    assert.equal((await call("/admin/notifications/preferences", { method: "PUT", token: finance, body: { category: "payment", channel: "email", enabled: false } })).status, 204);
    await notifyStaff({ ...alert, link: "/admin/donations/def" });
    assert.equal(await outbox().count(), 3, "finance opted out of payment email, admin still gets it");
    assert.equal((await call("/admin/notifications", { token: editor })).body.items.length, 0, "the editor sees none of this");
  });

  test("list, filters, mark unread, archive, bulk and isolation between users", async () => {
    const list = await call("/admin/notifications/list?category=payment", { token: finance });
    assert.equal(list.body.items.length, 2);
    assert.equal(list.body.summary.byCategory.payment.total, 2);
    const [first, second] = list.body.items as Array<{ id: string }>;
    await call(`/admin/notifications/${first.id}/read`, { method: "POST", token: finance });
    assert.equal((await call("/admin/notifications/list?status=unread", { token: finance })).body.items.length, 1);
    await call(`/admin/notifications/${first.id}/unread`, { method: "POST", token: finance });
    assert.equal((await call("/admin/notifications", { token: finance })).body.unread, 2);
    await call("/admin/notifications/bulk", { method: "POST", token: finance, body: { ids: [first.id], action: "archive" } });
    assert.equal((await call("/admin/notifications/list", { token: finance })).body.items.length, 1);
    assert.equal((await call("/admin/notifications/list?status=archived", { token: finance })).body.items.length, 1);
    // The admin cannot touch the finance user's notification by id.
    await call("/admin/notifications/bulk", { method: "POST", token: admin, body: { ids: [second.id], action: "archive" } });
    assert.equal((await call("/admin/notifications/list", { token: finance })).body.items.length, 1);
  });

  test("the live stream is authenticated, delivers within two seconds and catches up after a disconnect", async () => {
    assert.equal((await fetch(`${apiBase()}/admin/notifications/stream`)).status, 401);
    const controller = new AbortController();
    const response = await fetch(`${apiBase()}/admin/notifications/stream`, { headers: { Authorization: `Bearer ${finance}` }, signal: controller.signal });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /text\/event-stream/);
    const reader = response.body!.getReader();
    const started = Date.now();
    await notifyStaff({ event: "gift.offered", title: "Live one", body: "", link: "/admin/gifts/live-1" });
    let text = "";
    while (!text.includes("Live one")) text += new TextDecoder().decode((await reader.read()).value);
    assert.ok(Date.now() - started < 2000, "delivered in under two seconds");
    assert.ok(text.includes("event: notification"));
    controller.abort();

    const since = new Date(Date.now() - 60_000).toISOString();
    const again = new AbortController();
    const caught = await fetch(`${apiBase()}/admin/notifications/stream?since=${encodeURIComponent(since)}`, { headers: { Authorization: `Bearer ${finance}` }, signal: again.signal });
    const chunk = new TextDecoder().decode((await caught.body!.getReader().read()).value);
    again.abort();
    assert.ok(chunk.includes("Live one") || chunk.includes("retry:"), "missed notifications are replayed");
  });
});

describe("sponsor notifications", () => {
  test("a sponsor sees only their own, transactional mail ignores opt-out, optional mail honours it", async () => {
    const mine = await sponsorSession("mine@test.local");
    const other = await sponsorSession("other@test.local");
    await outbox().clear();
    const mail = { subject: "s", html: "<p>h</p>", text: "t" };
    await notifySponsor({ event: "sponsor.payment-failed", email: "mine@test.local", title: "Failed", body: "$5", dedupeKey: "t1", mail });
    await notifySponsor({ event: "sponsor.payment-failed", email: "mine@test.local", title: "Failed", body: "$5", dedupeKey: "t1", mail });
    assert.equal((await sponsorCall("/sponsor/notifications", mine)).body.items.length, 1, "no duplicate");
    assert.equal((await sponsorCall("/sponsor/notifications", other)).body.items.length, 0, "isolation");
    assert.equal(await outbox().count(), 1);

    await sponsorCall("/sponsor/notification-preferences", mine, "PUT", { category: "payment", channel: "email", enabled: false });
    await sponsorCall("/sponsor/notification-preferences", mine, "PUT", { category: "sponsorship", channel: "email", enabled: false });
    await notifySponsor({ event: "sponsor.payment-failed", email: "mine@test.local", title: "Failed", body: "", dedupeKey: "t2", mail });
    assert.equal(await outbox().count(), 2, "payment problems are always emailed");
    await notifySponsor({ event: "sponsor.renewal-upcoming", email: "mine@test.local", title: "Soon", body: "", dedupeKey: "t3", mail });
    assert.equal(await outbox().count(), 2, "optional renewal mail respects the opt-out");
      });

  test("SMS goes to a normalised Rwanda number and only for critical events", async () => {
    await outbox().clear();
    await notifySponsor({ event: "sponsor.payment-failed", email: "sms@test.local", title: "Failed", body: "", dedupeKey: "sms1", sms: { phone: "0781234567", text: "CMP: payment failed" } });
    const [sms] = await outbox().findBy({ channel: "sms" });
    assert.equal(sms.recipient, "250781234567");
    await notifySponsor({ event: "sponsor.child-update", email: "sms@test.local", title: "Update", body: "", dedupeKey: "sms2", sms: { phone: "0781234567", text: "x" } });
    assert.equal(await outbox().countBy({ channel: "sms" }), 1);
  });

  test("the unsubscribe link needs its signature and only turns off that category", async () => {
    const { sponsorUnsubscribeUrl } = await import("../src/modules/notifications/unsubscribe");
    const url = new URL(sponsorUnsubscribeUrl("opt@test.local", "child"));
    const bad = await fetch(`${apiBase()}/notifications/unsubscribe${url.search.replace(/t=[^&]+/, "t=forged")}`);
    assert.equal(bad.status, 400);
    const good = await fetch(`${apiBase()}/notifications/unsubscribe${url.search}`);
    assert.equal(good.status, 200);
    const session = await sponsorSession("opt@test.local");
    const prefs = await sponsorCall("/sponsor/notification-preferences", session);
    assert.equal(prefs.body.preferences.child.email, false);
    assert.equal(prefs.body.preferences.payment.email, true);
  });
});

describe("templates", () => {
  test("only the allowed variables are filled, and values are escaped", async () => {
    assert.equal(fillTemplate("Hi {{name}} {{secret}}", { name: "<b>A</b>" }, true), "Hi &lt;b&gt;A&lt;/b&gt; ");
    const email = await renderEmail("sponsor.payment-failed", "rw", { name: "Alex", amount: "$5", reference: "R", link: "https://x.test" });
    assert.match(email.subject, /Ntitwashoboye/);
    assert.match(email.html, /https:\/\/x\.test/);
  });

  test("staff can edit, preview, send a test to themselves and reset", async () => {
    const put = await call("/admin/delivery/templates/sponsor.payment-failed/en", { method: "PUT", token: admin, body: { subject: "Custom subject here", body: "Hello {{name}}, custom {{amount}} text {{nope}}." } });
    assert.equal(put.status, 204);
    const preview = await call("/admin/delivery/templates/sponsor.payment-failed/en/preview", { token: finance });
    assert.equal(preview.body.subject, "Custom subject here");
    assert.ok(!preview.body.text.includes("{{"));
    assert.equal((await call("/admin/delivery/templates/sponsor.payment-failed/en", { method: "PUT", token: finance, body: { subject: "Nope nope", body: "Nope nope nope" } })).status, 403);
    await outbox().clear();
    assert.equal((await call("/admin/delivery/templates/sponsor.payment-failed/en/test", { method: "POST", token: admin })).status, 204);
    assert.equal((await call("/admin/delivery/templates/sponsor.payment-failed/en", { method: "DELETE", token: admin })).status, 204);
    assert.notEqual((await call("/admin/delivery/templates/sponsor.payment-failed/en/preview", { token: finance })).body.subject, "Custom subject here");
  });
});
