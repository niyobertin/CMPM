import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { normalizeRwandaPhone } from "@cmp/shared/donations/config";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { SmsCampaign, SmsContact, SmsGroup, SmsMessage, SmsTemplate } from "../../entities";
import { HttpError, badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import { segments, senderId, smsProvider } from "./providers";
import { importContacts, readContactsFile, recordDelivery, startCampaign } from "./sms.service";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
const id = (request: Parameters<typeof param>[0], name = "id") => {
  const value = param(request, name);
  if (!isUuid(value)) throw notFound();
  return value;
};

/** Delivery reports from the provider (form-encoded). Unknown ids are ignored. */
export const publicSmsRoutes = Router();
publicSmsRoutes.post("/sms/delivery", async (request, response) => {
  if (request.body?.id && request.body?.status) await recordDelivery(String(request.body.id), String(request.body.status));
  response.status(200).end();
});

export const adminSmsRoutes = Router();
adminSmsRoutes.use("/sms", requirePermission("sms:send"));

adminSmsRoutes.get("/sms/overview", async (_request, response) => {
  const [contacts, optedOut, groups, templates, campaigns] = await Promise.all([
    dataSource.getRepository(SmsContact).count(),
    dataSource.getRepository(SmsContact).countBy({ optedOut: true }),
    dataSource.query(`SELECT g.*, count(m.contact_id)::int AS members FROM sms_groups g LEFT JOIN sms_group_members m ON m.group_id = g.id GROUP BY g.id ORDER BY g.name`),
    dataSource.getRepository(SmsTemplate).find({ order: { name: "ASC" } }),
    dataSource.query(
      `SELECT c.*, g.name AS group_name, count(m.id)::int AS total,
              count(m.id) FILTER (WHERE m.status = 'delivered')::int AS delivered,
              count(m.id) FILTER (WHERE m.status = 'sent')::int AS sent,
              count(m.id) FILTER (WHERE m.status = 'failed')::int AS failed,
              count(m.id) FILTER (WHERE m.status = 'queued')::int AS queued
       FROM sms_campaigns c LEFT JOIN sms_groups g ON g.id = c.group_id LEFT JOIN sms_messages m ON m.campaign_id = c.id
       GROUP BY c.id, g.name ORDER BY c.created_at DESC LIMIT 50`,
    ),
  ]);
  const provider = smsProvider();
  response.json({ contacts, optedOut, groups, templates, campaigns, provider: provider ? { name: provider.name, isTest: provider.isTest } : null, senderId: senderId() || null });
});

adminSmsRoutes.get("/sms/contacts", async (request, response) => {
  const q = String(request.query.q ?? "").trim();
  const query = dataSource.getRepository(SmsContact).createQueryBuilder("c").orderBy("c.created_at", "DESC").take(200);
  if (q) query.where("c.name ILIKE :q OR c.phone ILIKE :q", { q: `%${q}%` });
  response.json(await query.getMany());
});

adminSmsRoutes.post("/sms/contacts/import", upload.single("file"), async (request, response) => {
  const user = currentUser(request);
  if (!request.file || !/\.(xlsx|csv)$/i.test(request.file.originalname)) throw badRequest("Upload an .xlsx or .csv file.");
  const result = await importContacts(await readContactsFile(request.file.originalname, request.file.buffer));
  await audit({ userId: user.id, action: "import", entity: "sms_contact", summary: `Imported SMS contacts: ${result.created} new, ${result.updated} updated, ${result.errors.length} skipped` });
  response.status(201).json(result);
});

const contactSchema = z.object({ name: z.string().trim().max(120).default(""), phone: z.string().trim(), locale: z.enum(["en", "fr", "sw", "rw"]).default("rw") });

adminSmsRoutes.post("/sms/contacts", async (request, response) => {
  const input = parse(contactSchema, request.body);
  const phone = normalizeRwandaPhone(input.phone);
  if (!phone) throw badRequest("Enter a Rwandan mobile number.", { phone: "Enter a Rwandan mobile number, e.g. 078 123 4567." });
  await dataSource.getRepository(SmsContact).upsert({ ...input, phone }, ["phone"]);
  response.status(201).json({ ok: true });
});

adminSmsRoutes.patch("/sms/contacts/:id", async (request, response) => {
  const { optedOut } = parse(z.object({ optedOut: z.boolean() }), request.body);
  await dataSource.getRepository(SmsContact).update(id(request), { optedOut });
  response.status(204).end();
});

adminSmsRoutes.post("/sms/groups", async (request, response) => {
  const input = parse(z.object({ name: z.string().trim().min(2, "Name the group.").max(80), description: z.string().trim().max(300).default("") }), request.body);
  if (await dataSource.getRepository(SmsGroup).existsBy({ name: input.name })) throw badRequest("A group with this name exists.", { name: "A group with this name exists." });
  await dataSource.getRepository(SmsGroup).insert(input);
  response.status(201).json({ ok: true });
});

adminSmsRoutes.post("/sms/templates", async (request, response) => {
  const input = parse(z.object({ name: z.string().trim().min(2, "Name the template.").max(80), body: z.string().trim().min(2, "Write the message.").max(918) }), request.body);
  await dataSource.getRepository(SmsTemplate).insert(input);
  response.status(201).json({ ok: true });
});

adminSmsRoutes.delete("/sms/templates/:id", async (request, response) => {
  await dataSource.getRepository(SmsTemplate).delete(id(request));
  response.status(204).end();
});

const campaignSchema = z.object({
  title: z.string().trim().min(2, "Give the campaign a name.").max(120),
  groupId: z.union([z.uuid(), z.literal("all")]),
  body: z.string().trim().min(2, "Write the message.").max(918, "Keep it under 6 SMS (918 characters)."),
});

/** Creates the campaign and starts sending right away. */
adminSmsRoutes.post("/sms/campaigns", async (request, response) => {
  const user = currentUser(request);
  const input = parse(campaignSchema, request.body);
  if (!smsProvider()) throw new HttpError(400, "SMS is not configured yet (provider account and sender ID).");
  const campaign = await dataSource.getRepository(SmsCampaign).save(dataSource.getRepository(SmsCampaign).create({
    title: input.title, groupId: input.groupId === "all" ? null : input.groupId, body: input.body, senderId: senderId(), provider: smsProvider()!.name, createdBy: user.id,
  }));
  const count = await startCampaign(campaign);
  await audit({ userId: user.id, action: "create", entity: "sms_campaign", entityId: campaign.id, summary: `Sent SMS “${input.title}” to ${count} contacts (${segments(input.body)} SMS each)` });
  response.status(201).json({ id: campaign.id, recipients: count });
});

adminSmsRoutes.get("/sms/campaigns/:id", async (request, response) => {
  const campaign = await dataSource.getRepository(SmsCampaign).findOneBy({ id: id(request) });
  if (!campaign) throw notFound();
  const messages = await dataSource.getRepository(SmsMessage).find({ where: { campaignId: campaign.id }, order: { updatedAt: "DESC" }, take: 500 });
  response.json({ ...campaign, messages, segments: segments(campaign.body) });
});

