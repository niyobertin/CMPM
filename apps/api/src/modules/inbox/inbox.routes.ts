import { messageStatuses } from "@cmp/shared/enums";
import { isLocale } from "@cmp/shared/locales";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requireInternalKey, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ContactMessage, NewsletterSubscriber } from "../../entities";
import { param, parse } from "../../lib/http";
import { toCsv } from "../../lib/csv";

const messages = () => dataSource.getRepository(ContactMessage);
const subscribers = () => dataSource.getRepository(NewsletterSubscriber);
const locale = z.string().transform((value) => (isLocale(value) ? value : "en"));

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().trim().toLowerCase().max(200),
  phone: z.string().trim().max(40).optional().transform((value) => value || null),
  subject: z.enum(["general", "donation", "sponsorship", "volunteer", "partnership"]).catch("general"),
  message: z.string().trim().min(5).max(5000),
  locale,
});

/** Public (called by the web server): contact form and newsletter sign-up. */
export const publicInboxRoutes = Router();

publicInboxRoutes.post("/contact", requireInternalKey, async (request, response) => {
  await messages().insert(parse(contactSchema, request.body));
  response.status(201).json({ ok: true });
});

publicInboxRoutes.post("/newsletter", requireInternalKey, async (request, response) => {
  const data = parse(z.object({ email: z.email().trim().toLowerCase().max(200), locale }), request.body);
  await subscribers().upsert({ ...data, active: true }, ["email"]);
  response.status(201).json({ ok: true });
});

export const adminInboxRoutes = Router();
const inboxRead = requirePermission("inbox:read");
const inboxWrite = requirePermission("inbox:write");

adminInboxRoutes.get("/messages", inboxRead, async (request, response) => {
  const status = messageStatuses.find((s) => s === request.query.status);
  response.json(await messages().find({ where: status ? { status } : {}, order: { createdAt: "DESC" }, take: 200 }));
});

adminInboxRoutes.patch("/messages/:id", inboxWrite, async (request, response) => {
  const { status } = parse(z.object({ status: z.enum(messageStatuses) }), request.body);
  await messages().update(param(request, "id"), { status });
  response.status(204).end();
});

adminInboxRoutes.delete("/messages/:id", inboxWrite, async (request, response) => {
  const user = currentUser(request);
  await messages().delete(param(request, "id"));
  await audit({ userId: user.id, action: "delete", entity: "contact_message", entityId: param(request, "id"), summary: "Deleted a contact message" });
  response.status(204).end();
});

adminInboxRoutes.get("/subscribers", inboxRead, async (_request, response) => {
  response.json(await subscribers().find({ order: { createdAt: "DESC" } }));
});

adminInboxRoutes.patch("/subscribers/:id", inboxWrite, async (request, response) => {
  const { active } = parse(z.object({ active: z.boolean() }), request.body);
  await subscribers().update(param(request, "id"), { active });
  response.status(204).end();
});

adminInboxRoutes.delete("/subscribers/:id", inboxWrite, async (request, response) => {
  const user = currentUser(request);
  await subscribers().delete(param(request, "id"));
  await audit({ userId: user.id, action: "delete", entity: "subscriber", entityId: param(request, "id"), summary: "Deleted a newsletter subscriber" });
  response.status(204).end();
});

adminInboxRoutes.get("/subscribers.csv", inboxRead, async (request, response) => {
  const user = currentUser(request);
  const list = await subscribers().find({ where: { active: true }, order: { createdAt: "ASC" } });
  await audit({ userId: user.id, action: "export", entity: "subscriber", summary: `Exported ${list.length} newsletter subscribers` });
  response
    .set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-newsletter-subscribers.csv"' })
    .send(toCsv([["email", "language", "joined"], ...list.map((s) => [s.email, s.locale, s.createdAt.toISOString()])]));
});
