import { categoryLabels, notificationCategories, notificationChannels } from "@cmp/shared/notifications";
import { Router } from "express";
import { MoreThan } from "typeorm";
import { z } from "zod";
import { dataSource } from "../../data-source";
import { SponsorNotification } from "../../entities";
import { isUuid, param, parse } from "../../lib/http";
import { sponsorEmail } from "../sponsorship/portal.routes";
import { applyAction, bulkSchema, feedQuery, listFeed, markAllRead, summarize, unreadCount, type Owner } from "./feed";
import { openStream, sponsorChannel } from "./hub";
import { ownerPreferences, savePreference } from "./preferences";
import { toLiveSponsor } from "./sponsor";
import { validUnsubscribe } from "./unsubscribe";

const notifications = () => dataSource.getRepository(SponsorNotification);
const ownerOf = (email: string): Owner => ({ property: "email", value: email.toLowerCase() });

/** A sponsor's own notifications. The signed-in session decides whose; nobody can ask for another sponsor's. */
export const sponsorNotificationRoutes = Router();

sponsorNotificationRoutes.get("/sponsor/notifications", async (request, response) => {
  const owner = ownerOf(await sponsorEmail(request));
  const query = feedQuery.parse(request.query);
  const [{ items, total }, summary] = await Promise.all([listFeed(notifications(), owner, query), summarize(notifications(), owner)]);
  response.json({ items: items.map((row) => ({ ...toLiveSponsor(row), archived: Boolean(row.archivedAt) })), total, page: query.page, pageSize: query.pageSize, unread: summary.unread, summary });
});

sponsorNotificationRoutes.get("/sponsor/notifications/unread-count", async (request, response) => {
  response.json({ unread: await unreadCount(notifications(), ownerOf(await sponsorEmail(request))) });
});

sponsorNotificationRoutes.get("/sponsor/notifications/stream", async (request, response) => {
  const email = (await sponsorEmail(request)).toLowerCase();
  const since = request.get("last-event-id") ?? (typeof request.query.since === "string" ? request.query.since : null);
  await openStream(response, {
    channel: sponsorChannel(email),
    since,
    catchUp: async (date) => (await notifications().find({ where: { email, createdAt: MoreThan(date) }, order: { createdAt: "ASC" }, take: 50 })).map(toLiveSponsor),
  });
});

sponsorNotificationRoutes.post("/sponsor/notifications/read-all", async (request, response) => {
  await markAllRead(notifications(), ownerOf(await sponsorEmail(request)));
  response.status(204).end();
});

sponsorNotificationRoutes.post("/sponsor/notifications/bulk", async (request, response) => {
  const { ids, action } = parse(bulkSchema, request.body);
  response.json({ changed: await applyAction(notifications(), ownerOf(await sponsorEmail(request)), ids, action) });
});

for (const action of ["read", "unread", "archive"] as const) {
  sponsorNotificationRoutes.post(`/sponsor/notifications/:id/${action}`, async (request, response) => {
    const owner = ownerOf(await sponsorEmail(request));
    const id = param(request, "id");
    if (isUuid(id)) await applyAction(notifications(), owner, [id], action);
    response.status(204).end();
  });
}

const preferenceSchema = z.object({ category: z.enum(notificationCategories), channel: z.enum(notificationChannels), enabled: z.boolean() });

sponsorNotificationRoutes.get("/sponsor/notification-preferences", async (request, response) => {
  const email = (await sponsorEmail(request)).toLowerCase();
  response.json({ categories: notificationCategories.map((key) => ({ key, label: categoryLabels[key] })), channels: notificationChannels, preferences: await ownerPreferences("sponsor", email, notificationCategories) });
});

sponsorNotificationRoutes.put("/sponsor/notification-preferences", async (request, response) => {
  const email = (await sponsorEmail(request)).toLowerCase();
  const { category, channel, enabled } = parse(preferenceSchema, request.body);
  await savePreference("sponsor", email, category, channel, enabled);
  response.status(204).end();
});

/**
 * One-click unsubscribe from optional email of one category (the link in the email footer). Signed, so it
 * only works for the address it was sent to. Receipts and payment problems cannot be unsubscribed.
 */
sponsorNotificationRoutes.all("/notifications/unsubscribe", async (request, response) => {
  const email = String(request.query.email ?? "").toLowerCase();
  const category = String(request.query.category ?? "");
  const allowed = (notificationCategories as readonly string[]).includes(category);
  if (!email || !allowed || !validUnsubscribe(email, category, String(request.query.t ?? ""))) {
    response.status(400).type("html").send("<p>This link is not valid.</p>");
    return;
  }
  await savePreference("sponsor", email, category as (typeof notificationCategories)[number], "email", false);
  response.type("html").send("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='font-family:Arial;max-width:32rem;margin:3rem auto;padding:0 1rem'><h1 style='font-size:1.25rem'>You are unsubscribed</h1><p>You will no longer get these optional emails. Receipts and payment problems are still sent. You can change this any time in your sponsor account.</p>");
});
