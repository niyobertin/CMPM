import { categoryLabels, notificationCategories, notificationChannels, notificationEvents } from "@cmp/shared/notifications";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Notification, NotificationTemplate, StaffNotification } from "../../entities";
import { badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import { sendEmail, verifySmtp } from "../email/mailer";
import { applyAction, bulkSchema, feedQuery, listFeed, markAllRead, summarize, unreadCount, type Owner } from "./feed";
import { openStream, staffChannel } from "./hub";
import { outboxHealth, retryNow } from "./outbox";
import { smtpConfigProblems } from "./monitor";
import { ownerPreferences, savePreference } from "./preferences";
import { insertAndPush, toLive } from "./staff";
import { builtInCopy, isTemplateKey, renderEmail, sampleVariables, templateCopy, templateKeys, templateVariables } from "./templates";
import { locales } from "@cmp/shared/locales";
import { MoreThan } from "typeorm";

const notifications = () => dataSource.getRepository(StaffNotification);
const ownerOf = (userId: string): Owner => ({ property: "userId", value: userId });

/** The staff notification centre, the bell and the delivery monitor. Every query is scoped to the signed-in user. */
export const adminNotificationRoutes = Router();

const publicItem = (row: StaffNotification) => toLive(row);

/** The bell: latest notifications (?unread=1 for the Unread tab) and how many are unread. */
adminNotificationRoutes.get("/notifications", async (request, response) => {
  const user = currentUser(request);
  const unreadOnly = request.query.unread === "1";
  const [{ items }, unread] = await Promise.all([
    listFeed(notifications(), ownerOf(user.id), feedQuery.parse({ status: unreadOnly ? "unread" : "all", pageSize: 15 })),
    unreadCount(notifications(), ownerOf(user.id)),
  ]);
  response.json({ unread, items: items.map(publicItem) });
});

/** The full list with filters, plus the numbers for the summary cards and tabs. */
adminNotificationRoutes.get("/notifications/list", async (request, response) => {
  const user = currentUser(request);
  const query = feedQuery.parse(request.query);
  const [{ items, total }, summary] = await Promise.all([listFeed(notifications(), ownerOf(user.id), query), summarize(notifications(), ownerOf(user.id))]);
  response.json({ items: items.map((row) => ({ ...publicItem(row), archived: Boolean(row.archivedAt) })), total, page: query.page, pageSize: query.pageSize, summary });
});

/** Live notifications (server-sent events). `Last-Event-ID` / `?since=` catches up on anything missed while offline. */
adminNotificationRoutes.get("/notifications/stream", async (request, response) => {
  const user = currentUser(request);
  const since = request.get("last-event-id") ?? (typeof request.query.since === "string" ? request.query.since : null);
  await openStream(response, {
    channel: staffChannel(user.id),
    since,
    catchUp: async (date) => (await notifications().find({ where: { userId: user.id, createdAt: MoreThan(date) }, order: { createdAt: "ASC" }, take: 50 })).map(toLive),
  });
});

adminNotificationRoutes.post("/notifications/read-all", async (request, response) => {
  await markAllRead(notifications(), ownerOf(currentUser(request).id));
  response.status(204).end();
});

adminNotificationRoutes.post("/notifications/bulk", async (request, response) => {
  const { ids, action } = parse(bulkSchema, request.body);
  const changed = await applyAction(notifications(), ownerOf(currentUser(request).id), ids, action);
  response.json({ changed });
});

for (const action of ["read", "unread", "archive"] as const) {
  adminNotificationRoutes.post(`/notifications/:id/${action}`, async (request, response) => {
    const id = param(request, "id");
    if (isUuid(id)) await applyAction(notifications(), ownerOf(currentUser(request).id), [id], action);
    response.status(204).end();
  });
}

/** Sends a test notification to the signed-in user only: shows that the live connection works. */
adminNotificationRoutes.post("/notifications/test", async (request, response) => {
  const user = currentUser(request);
  await insertAndPush([{ userId: user.id, kind: "system.test", category: "system", severity: "info", title: "Test notification", body: "If you can see this without refreshing, live delivery works.", link: "/admin/notifications", dedupeKey: `test:${user.id}:${Date.now()}` }]);
  response.status(204).end();
});

// ---------- Preferences ----------

const preferenceSchema = z.object({ category: z.enum(notificationCategories), channel: z.enum(notificationChannels), enabled: z.boolean() });

adminNotificationRoutes.get("/notifications/preferences", async (request, response) => {
  const preferences = await ownerPreferences("staff", currentUser(request).id, notificationCategories);
  response.json({ categories: notificationCategories.map((key) => ({ key, label: categoryLabels[key] })), channels: notificationChannels, preferences });
});

adminNotificationRoutes.put("/notifications/preferences", async (request, response) => {
  const { category, channel, enabled } = parse(preferenceSchema, request.body);
  if (channel === "sms") throw badRequest("Staff alerts are not sent by SMS.");
  await savePreference("staff", currentUser(request).id, category, channel, enabled);
  response.status(204).end();
});

/** Which events exist and who gets them (the matrix, read from the catalog). */
adminNotificationRoutes.get("/notifications/events", (_request, response) => {
  response.json(Object.entries(notificationEvents).map(([key, event]) => ({ key, label: event.label, category: event.category, audience: event.audience, permission: "permission" in event ? event.permission : null, channels: event.channels })));
});

// ---------- Delivery monitor (outbox) ----------

const deliveryRead = requirePermission("delivery:read");
const deliveryWrite = requirePermission("delivery:write");

const deliveryQuery = z.object({
  status: z.enum(["queued", "sending", "sent", "failed", "dead", "skipped"]).optional().catch(undefined),
  channel: z.enum(["email", "sms"]).optional().catch(undefined),
  q: z.string().trim().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(25),
});

/** Delivery logs. The message content is never returned, only who, what kind, status and the error. */
adminNotificationRoutes.get("/delivery", deliveryRead, async (request, response) => {
  const query = deliveryQuery.parse(request.query);
  const builder = dataSource.getRepository(Notification).createQueryBuilder("n");
  if (query.status) builder.andWhere("n.status = :status", { status: query.status });
  if (query.channel) builder.andWhere("n.channel = :channel", { channel: query.channel });
  if (query.q) builder.andWhere("(n.recipient ILIKE :q OR n.kind ILIKE :q)", { q: `%${query.q.replace(/[%_]/g, "\\$&")}%` });
  const [rows, total] = await builder.orderBy("n.createdAt", "DESC").skip((query.page - 1) * query.pageSize).take(query.pageSize).getManyAndCount();
  const items = rows.map(({ id, channel, kind, category, recipient, status, attempts, lastError, createdAt, sentAt, nextAttemptAt }) => ({ id, channel, kind, category, recipient, status, attempts, lastError, createdAt, sentAt, nextAttemptAt }));
  response.json({ items, total, page: query.page, pageSize: query.pageSize });
});

adminNotificationRoutes.get("/delivery/health", deliveryRead, async (request, response) => {
  const smtp = request.query.verify === "1" ? await verifySmtp() : null;
  response.json({ ...(await outboxHealth()), configProblems: smtpConfigProblems(), smtp });
});

adminNotificationRoutes.post("/delivery/retry-dead", deliveryWrite, async (request, response) => {
  const dead = await dataSource.getRepository(Notification).find({ where: { status: "dead" }, select: { id: true }, take: 500 });
  for (const { id } of dead) await retryNow(id);
  await audit({ userId: currentUser(request).id, action: "update", entity: "notification", summary: `Retried ${dead.length} undelivered message(s)` });
  response.json({ retried: dead.length });
});

adminNotificationRoutes.post("/delivery/:id/retry", deliveryWrite, async (request, response) => {
  const id = param(request, "id");
  if (!isUuid(id) || !(await retryNow(id))) throw notFound("Only undelivered messages can be retried.");
  await audit({ userId: currentUser(request).id, action: "update", entity: "notification", entityId: id, summary: "Retried an undelivered message" });
  response.status(204).end();
});

// ---------- Templates ----------

const localeSchema = z.enum(locales);

adminNotificationRoutes.get("/delivery/templates", deliveryRead, async (_request, response) => {
  const saved = await dataSource.getRepository(NotificationTemplate).find();
  response.json({
    variables: templateVariables,
    templates: templateKeys.flatMap((key) => locales.map((locale) => ({ key, locale, custom: saved.some((row) => row.key === key && row.locale === locale), ...builtInCopy(key, locale) }))),
  });
});

function templateParams(request: Parameters<typeof param>[0]) {
  const key = param(request, "key");
  if (!isTemplateKey(key)) throw notFound("Unknown template.");
  return { key, locale: localeSchema.parse(param(request, "locale")) };
}

adminNotificationRoutes.get("/delivery/templates/:key/:locale", deliveryRead, async (request, response) => {
  const { key, locale } = templateParams(request);
  response.json({ ...(await templateCopy(key, locale)), builtIn: builtInCopy(key, locale), variables: templateVariables });
});

/** Preview with sample values: the exact email, rendered with the same layout the sponsor would get. */
adminNotificationRoutes.get("/delivery/templates/:key/:locale/preview", deliveryRead, async (request, response) => {
  const { key, locale } = templateParams(request);
  response.json(await renderEmail(key, locale, sampleVariables));
});

const templateBody = z.object({ subject: z.string().trim().min(3).max(150), body: z.string().trim().min(10).max(2000) });

adminNotificationRoutes.put("/delivery/templates/:key/:locale", deliveryWrite, async (request, response) => {
  const { key, locale } = templateParams(request);
  const data = parse(templateBody, request.body);
  await dataSource.getRepository(NotificationTemplate).upsert({ key, locale, ...data, updatedBy: currentUser(request).id }, ["key", "locale"]);
  await audit({ userId: currentUser(request).id, action: "update", entity: "notification-template", summary: `Edited ${key} (${locale})` });
  response.status(204).end();
});

adminNotificationRoutes.delete("/delivery/templates/:key/:locale", deliveryWrite, async (request, response) => {
  const { key, locale } = templateParams(request);
  await dataSource.getRepository(NotificationTemplate).delete({ key, locale });
  await audit({ userId: currentUser(request).id, action: "update", entity: "notification-template", summary: `Reset ${key} (${locale}) to the built-in text` });
  response.status(204).end();
});

/** Sends the template, with sample values, to the signed-in user's own address only. */
adminNotificationRoutes.post("/delivery/templates/:key/:locale/test", deliveryWrite, async (request, response) => {
  const { key, locale } = templateParams(request);
  const email = await renderEmail(key, locale, sampleVariables);
  const result = await sendEmail({ to: currentUser(request).email, ...email, subject: `[Test] ${email.subject}` });
  if (!result.ok) throw badRequest(result.error);
  response.status(204).end();
});
