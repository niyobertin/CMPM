import type { NotificationEventType } from "@cmp/shared/notifications";
import { dataSource } from "../../data-source";
import { Notification } from "../../entities";
import { emailMode } from "../email/mailer";
import { outboxHealth, type OutboxHealth } from "./outbox";
import { reconcilePaymentAlerts } from "../donations/payment-notifications";
import { notifyStaff } from "./staff";

const LINK = "/admin/notifications?tab=delivery";
/** The same problem alerts again only after this long, so a long outage is not a flood. */
const COOLDOWN_HOURS = 6;
const BACKLOG_COUNT = 20;
const BACKLOG_MINUTES = 15;
const STALE_MINUTES = 5;

/** Problems with the email settings that are visible without connecting (a half-filled SMTP setup, a bad port). */
export function smtpConfigProblems(env: NodeJS.ProcessEnv = process.env): string[] {
  if (env.SMTP_URL) return /^smtps?:\/\//.test(env.SMTP_URL) ? [] : ["SMTP_URL must start with smtp:// or smtps://."];
  if (!env.SMTP_HOST) return env.NODE_ENV === "production" ? ["Email is not configured: set SMTP_HOST (or SMTP_URL)."] : [];
  const problems: string[] = [];
  if (env.SMTP_PORT && !(Number(env.SMTP_PORT) > 0 && Number(env.SMTP_PORT) < 65536)) problems.push("SMTP_PORT is not a valid port.");
  if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS)) problems.push("SMTP_USER and SMTP_PASS must be set together.");
  if (!env.MAIL_FROM) problems.push("MAIL_FROM is not set; the default sender may be rejected by your provider.");
  return problems;
}

type Problem = { event: NotificationEventType; title: string; body: string };

/** What is wrong right now, judged from the outbox numbers and the email settings. */
export function problemsFrom(health: OutboxHealth, queuedEmails: number, now = new Date()): Problem[] {
  const found: Problem[] = [];
  if (health.dueNow >= BACKLOG_COUNT || (health.oldestDueMinutes ?? 0) >= BACKLOG_MINUTES) {
    found.push({ event: "system.outbox-backlog", title: "Messages are piling up", body: `${health.dueNow} message(s) are waiting; the oldest for ${health.oldestDueMinutes ?? 0} min.` });
  }
  if (health.dead > 0) found.push({ event: "system.outbox-dead", title: "Some messages could not be delivered", body: `${health.dead} message(s) gave up after repeated failures. Open Delivery logs to retry them.` });
  const configProblems = smtpConfigProblems();
  if ((emailMode() === "off" && queuedEmails > 0) || configProblems.length > 0) {
    found.push({ event: "system.smtp-misconfigured", title: "Email is not working", body: configProblems[0] ?? "Email is not configured, so queued emails cannot be sent." });
  }
  const beat = health.lastHeartbeat ? new Date(health.lastHeartbeat) : null;
  if (beat && now.getTime() - beat.getTime() > STALE_MINUTES * 60_000) {
    found.push({ event: "system.worker-stale", title: "The message sender has stopped", body: `No sending activity since ${beat.toISOString()}. Restart the API if this continues.` });
  }
  return found;
}

/** Raises in-app (and email) alerts to the staff who manage settings, at most once per cooldown window per problem. */
export async function checkOutboxHealth(now = new Date()): Promise<NotificationEventType[]> {
  const health = await outboxHealth(now);
  const queuedEmails = await dataSource.getRepository(Notification).countBy({ status: "queued", channel: "email" });
  const problems = problemsFrom(health, queuedEmails, now);
  const bucket = Math.floor(now.getTime() / (COOLDOWN_HOURS * 3_600_000));
  for (const problem of problems) {
    await notifyStaff({ event: problem.event, title: problem.title, body: problem.body, link: LINK, dedupeKey: `${problem.event}:${bucket}` });
  }
  return problems.map((problem) => problem.event);
}

/** Looks at the outbox every five minutes. */
export function startOutboxMonitor(): void {
  const run = async () => {
    await checkOutboxHealth();
    await reconcilePaymentAlerts();
  };
  setInterval(() => void run().catch((error) => console.error("Outbox monitor failed", error)), 5 * 60_000).unref();
}

