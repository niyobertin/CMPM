import { countByStatus, pageOfQuery, wantsPage, withinDays } from "../../lib/paged-query";
import { messageStatuses } from "@cmp/shared/enums";
import { isLocale } from "@cmp/shared/locales";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requireInternalKey, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { In } from "typeorm";
import { ContactMessage, NewsletterCampaign, NewsletterSubscriber, User } from "../../entities";
import { emailMode, sendEmail } from "../email/mailer";
import { audience, newsletterEmail, sendCampaign, verifyUnsubscribe } from "../email/newsletter";
import { isRichText } from "@cmp/shared/localized";
import { cleanHtml } from "../../lib/rich-text";
import { HttpError, param, parse } from "../../lib/http";
import { alertStaffOfContact } from "./contact-alert";
import { contactReplySchema, listReplies, replyToMessage } from "./contact-reply";
import { toCsv } from "@cmp/shared/csv";
import { rateLimit } from "../../lib/rate-limit";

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

publicInboxRoutes.post("/contact", requireInternalKey, rateLimit({ name: "contact", max: 5, windowMinutes: 10 }), async (request, response) => {
  const data = parse(contactSchema, request.body);
  const { identifiers } = await messages().insert(data);
  await alertStaffOfContact({ id: identifiers[0].id, ...data });
  response.status(201).json({ ok: true });
});

publicInboxRoutes.post("/newsletter", requireInternalKey, rateLimit({ name: "newsletter", max: 5, windowMinutes: 10 }), async (request, response) => {
  const data = parse(z.object({ email: z.email().trim().toLowerCase().max(200), locale }), request.body);
  await subscribers().upsert({ ...data, active: true }, ["email"]);
  response.status(201).json({ ok: true });
});

export const adminInboxRoutes = Router();
const inboxRead = requirePermission("inbox:read");
const inboxWrite = requirePermission("inbox:write");

adminInboxRoutes.get("/messages", inboxRead, async (request, response) => {
  const status = messageStatuses.find((s) => s === request.query.status);
  if (wantsPage(request.query)) {
    const found = withinDays(messages().createQueryBuilder("m"), request.query);
    const statusCounts = await countByStatus(found);
    if (status) found.andWhere("m.status = :status", { status });
    return void response.json({ ...(await pageOfQuery(found, request.query)), statusCounts });
  }
  response.json(await messages().find({ where: status ? { status } : {}, order: { createdAt: "DESC" }, take: 200 }));
});

adminInboxRoutes.patch("/messages/:id", inboxWrite, async (request, response) => {
  const { status } = parse(z.object({ status: z.enum(messageStatuses) }), request.body);
  await messages().update(param(request, "id"), { status });
  response.status(204).end();
});

/** Replies sent for one message (newest first), each with who sent it and the live delivery status. */
adminInboxRoutes.get("/messages/:id/replies", inboxRead, async (request, response) => {
  response.json(await listReplies(param(request, "id")));
});

/** Emails an answer to the sender through the outbox (retried on failure) and records it in the history. */
adminInboxRoutes.post("/messages/:id/replies", inboxWrite, async (request, response) => {
  const user = currentUser(request);
  const reply = await replyToMessage(param(request, "id"), parse(contactReplySchema, request.body), user);
  await audit({ userId: user.id, action: "create", entity: "contact_reply", entityId: reply.id, summary: `Replied to a contact message from ${reply.recipient}` });
  response.status(201).json(reply);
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

// ---------- Newsletter campaigns (CMPM-16) ----------

/** One-click unsubscribe from the link in every newsletter (signed, so only the recipient can use it). */
publicInboxRoutes.post("/newsletter/unsubscribe", async (request, response) => {
  const { email, token } = parse(z.object({ email: z.email().trim().toLowerCase(), token: z.string().max(64) }), request.body);
  if (!verifyUnsubscribe(email, token)) throw new HttpError(400, "This unsubscribe link is not valid.");
  await subscribers().update({ email }, { active: false });
  response.json({ ok: true });
});

/** Sent newsletters (newest first, with who sent them) and how email is delivered right now. */
adminInboxRoutes.get("/newsletters", inboxRead, async (_request, response) => {
  const campaigns = await dataSource.getRepository(NewsletterCampaign).find({ order: { createdAt: "DESC" }, take: 100 });
  const senderIds = [...new Set(campaigns.map((c) => c.createdBy).filter((id): id is string => Boolean(id)))];
  const senders = senderIds.length ? await dataSource.getRepository(User).find({ where: { id: In(senderIds) }, select: { id: true, name: true } }) : [];
  const names = new Map(senders.map((u) => [u.id, u.name]));
  response.json({ campaigns: campaigns.map((c) => ({ ...c, sentBy: c.createdBy ? (names.get(c.createdBy) ?? null) : null })), emailMode: emailMode() });
});

/** Newsletter text: editor HTML is cleaned (scripts, styles and unsafe links removed); plain text is kept as typed. */
const newsletterBody = z
  .string()
  .max(40_000)
  .transform((value) => (isRichText(value) ? cleanHtml(value) : value.trim()))
  .refine((value) => value.replace(/<[^>]+>/g, "").trim().length >= 10, "Write the newsletter (at least a sentence).");

const campaignSchema = z.object({
  subject: z.string().trim().min(3, "Write a subject line.").max(150),
  body: newsletterBody,
  locale: z.enum(["all", "en", "fr", "sw", "rw"]).default("all"),
  test: z.union([z.literal("1"), z.literal("")]).optional(),
});

/** Sends the newsletter (or, with test=1, only to the signed-in staff member). */
adminInboxRoutes.post("/newsletters", inboxWrite, async (request, response) => {
  const user = currentUser(request);
  const input = parse(campaignSchema, request.body);
  if (emailMode() === "off") throw new HttpError(400, "Email is not configured yet (SMTP_URL).");
  if (input.test === "1") {
    const result = await sendEmail(newsletterEmail(input, { email: user.email, locale: input.locale === "all" ? "en" : input.locale }));
    if (!result.ok) throw new HttpError(400, `Test email failed: ${result.error}`);
    response.json({ test: true, to: user.email });
    return;
  }
  const recipients = (await audience(input.locale)).length;
  if (recipients === 0) throw new HttpError(400, "No active subscribers for this language.");
  const campaign = await dataSource.getRepository(NewsletterCampaign).save(dataSource.getRepository(NewsletterCampaign).create({ ...input, recipients, createdBy: user.id }));
  setImmediate(() => void sendCampaign(campaign.id).catch((error) => console.error("Newsletter send failed", error)));
  await audit({ userId: user.id, action: "create", entity: "newsletter", entityId: campaign.id, summary: `Sent newsletter “${input.subject}” to ${recipients} subscribers (${input.locale})` });
  response.status(201).json({ id: campaign.id, recipients });
});
