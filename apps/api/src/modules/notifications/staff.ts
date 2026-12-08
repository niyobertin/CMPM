import { can, type Permission } from "@cmp/shared/permissions";
import { Router } from "express";
import { IsNull } from "typeorm";
import { currentUser } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Notification, StaffNotification, User } from "../../entities";
import { param } from "../../lib/http";

type Alert = {
  /** Only staff whose role has this permission are notified. */
  permission: Permission;
  kind: string;
  title: string;
  body: string;
  /** Dashboard path the notification opens, e.g. /admin/letters/<id>. */
  link: string;
  /** Optional email with a button to the same page. */
  email?: (user: User) => { subject: string; html: string; text: string };
};

const notifications = () => dataSource.getRepository(StaffNotification);

/**
 * Tells every active staff member who may act on it: a bell notification in the dashboard,
 * plus an email (through the outbox, so it is retried) with a button to the same page.
 */
export async function notifyStaff(alert: Alert): Promise<number> {
  const staff = (await dataSource.getRepository(User).findBy({ active: true })).filter((user) => can(user.role, alert.permission));
  if (staff.length === 0) return 0;
  await notifications().insert(staff.map((user) => ({ userId: user.id, kind: alert.kind, title: alert.title, body: alert.body, link: alert.link })));
  if (!alert.email) return staff.length;
  const email = alert.email;
  const emails = staff.map((user) => ({
    channel: "email" as const,
    kind: "staff-alert",
    dedupeKey: `${alert.kind}:${alert.link}:${user.id}`,
    recipient: user.email,
    payload: email(user),
  }));
  await dataSource.createQueryBuilder().insert().into(Notification).values(emails).orIgnore().execute();
  return staff.length;
}

/** Marks the signed-in user's notifications that point at `link` as read (they opened the page). */
export async function markLinkRead(userId: string, link: string): Promise<void> {
  await notifications().update({ userId, link, readAt: IsNull() }, { readAt: new Date() });
}

/** The bell: the signed-in user's latest notifications and how many are unread. */
export const adminNotificationRoutes = Router();

adminNotificationRoutes.get("/notifications", async (request, response) => {
  const user = currentUser(request);
  const [items, unread] = await Promise.all([
    notifications().find({ where: { userId: user.id }, order: { createdAt: "DESC" }, take: 15 }),
    notifications().countBy({ userId: user.id, readAt: IsNull() }),
  ]);
  response.json({ unread, items: items.map(({ id, kind, title, body, link, readAt, createdAt }) => ({ id, kind, title, body, link, read: Boolean(readAt), createdAt })) });
});

adminNotificationRoutes.post("/notifications/read-all", async (request, response) => {
  await notifications().update({ userId: currentUser(request).id, readAt: IsNull() }, { readAt: new Date() });
  response.status(204).end();
});

adminNotificationRoutes.post("/notifications/:id/read", async (request, response) => {
  await notifications().update({ id: param(request, "id"), userId: currentUser(request).id, readAt: IsNull() }, { readAt: new Date() });
  response.status(204).end();
});
