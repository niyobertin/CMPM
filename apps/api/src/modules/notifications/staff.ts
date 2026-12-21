import { can } from "@cmp/shared/permissions";
import { notificationEvents, type NotificationEventType } from "@cmp/shared/notifications";
import { In, IsNull } from "typeorm";
import { dataSource } from "../../data-source";
import { Notification, StaffNotification, User } from "../../entities";
import { addUnsubscribe, staffUnsubscribeUrl } from "./unsubscribe";
import { publish, staffChannel, type LiveNotification } from "./hub";
import { allowedOwners } from "./preferences";

export type ReadyEmail = { subject: string; html: string; text: string; headers?: Record<string, string>; replyTo?: string };

type Alert = {
  /** The catalog event: decides who is told (by permission), the category, severity and channels. */
  event: NotificationEventType;
  title: string;
  body: string;
  /** Dashboard path the notification opens, e.g. /admin/letters/<id>. */
  link: string;
  /** Identifies this occurrence (default: event + link). The same key never notifies a person twice. */
  dedupeKey?: string;
  /** Optional email with a button to the same page. */
  email?: (user: User) => ReadyEmail;
};

const notifications = () => dataSource.getRepository(StaffNotification);

export function toLive(row: StaffNotification): LiveNotification {
  return { id: row.id, kind: row.kind, category: row.category, severity: row.severity, title: row.title, body: row.body, link: row.link, read: Boolean(row.readAt), createdAt: row.createdAt.toISOString() };
}

/** Active staff whose role may act on this event. Roles and permissions decide; no address is hard-coded. */
export async function staffFor(event: NotificationEventType): Promise<User[]> {
  const definition = notificationEvents[event];
  if (!("permission" in definition)) return [];
  const permission = definition.permission;
  return (await dataSource.getRepository(User).findBy({ active: true })).filter((user) => can(user.role, permission));
}

/**
 * Tells every active staff member who may act on the event: a bell notification (pushed live to open
 * dashboards) plus an email through the outbox (retried), each respecting the person's preferences.
 * Safe to call again for the same occurrence: dedupe keys stop duplicates. Returns how many people it concerns.
 */
export async function notifyStaff(alert: Alert): Promise<number> {
  const definition = notificationEvents[alert.event];
  const staff = await staffFor(alert.event);
  if (staff.length === 0) return 0;
  const ids = staff.map((user) => user.id);
  const base = alert.dedupeKey ?? `${alert.event}:${alert.link}`;

  const inApp = await allowedOwners("staff", definition.category, "in_app", ids);
  const rows = staff.filter((user) => inApp.has(user.id)).map((user) => ({ userId: user.id, kind: alert.event, category: definition.category, severity: definition.severity, title: alert.title, body: alert.body, link: alert.link, dedupeKey: `${base}:${user.id}` }));
  if (rows.length > 0) await insertAndPush(rows);

  const wantsEmail = alert.email && (definition.channels as readonly string[]).includes("email");
  if (wantsEmail) await queueStaffEmails(alert, staff, base, definition.category);
  return staff.length;
}

export async function insertAndPush(rows: Array<Partial<StaffNotification> & { dedupeKey: string }>): Promise<void> {
  const inserted = await notifications().createQueryBuilder().insert().values(rows).orIgnore().returning("id").execute();
  const ids = (inserted.raw as Array<{ id: string }>).map((row) => row.id);
  if (ids.length === 0) return;
  for (const row of await notifications().findBy({ id: In(ids) })) publish(staffChannel(row.userId), toLive(row));
}

async function queueStaffEmails(alert: Alert, staff: User[], base: string, category: Parameters<typeof allowedOwners>[1]): Promise<void> {
  const emailOk = await allowedOwners("staff", category, "email", staff.map((user) => user.id));
  const emails = staff.filter((user) => emailOk.has(user.id)).map((user) => ({
    channel: "email" as const,
    kind: "staff-alert",
    category,
    dedupeKey: `${base}:${user.id}:email`,
    recipient: user.email,
    payload: addUnsubscribe(alert.email!(user), staffUnsubscribeUrl()),
  }));
  if (emails.length > 0) await dataSource.createQueryBuilder().insert().into(Notification).values(emails).orIgnore().execute();
}

/** Marks the signed-in user's notifications that point at `link` as read (they opened the page). */
export async function markLinkRead(userId: string, link: string): Promise<void> {
  await notifications().update({ userId, link, readAt: IsNull() }, { readAt: new Date() });
}
