import { countByStatus, pageOfQuery, wantsPage, withinDays } from "../../lib/paged-query";
import { giftStatuses } from "@cmp/shared/enums";
import { giftSchema } from "@cmp/shared/donations/gift-validation";
import { isLocale } from "@cmp/shared/locales";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requireInternalKey, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Gift } from "../../entities";
import { isUuid, notFound, param, parse } from "../../lib/http";
import { alertStaffOfGiftOffer } from "./gift-alert";
import { changeGiftStatus, createGift, distribute, getGift } from "./gifts.service";
import { rateLimit } from "../../lib/rate-limit";

export const publicGiftRoutes = Router();

publicGiftRoutes.post("/gifts", requireInternalKey, rateLimit({ name: "gifts", max: 5, windowMinutes: 10 }), async (request, response) => {
  const input = parse(giftSchema, request.body);
  const locale = isLocale(String(request.body.locale)) ? String(request.body.locale) : "en";
  const gift = await createGift(input, locale);
  await alertStaffOfGiftOffer(gift, input.organization || input.name);
  response.status(201).json({ reference: gift.reference });
});

export const adminGiftRoutes = Router();
const read = requirePermission("donations:read");
const write = requirePermission("donations:write");

function giftId(request: Parameters<typeof param>[0]): string {
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound();
  return id;
}

adminGiftRoutes.get("/gifts", read, async (request, response) => {
  const status = giftStatuses.find((s) => s === request.query.status);
  if (wantsPage(request.query)) {
    const found = withinDays(dataSource.getRepository(Gift).createQueryBuilder("g").leftJoinAndSelect("g.donor", "donor"), request.query);
    const statusCounts = await countByStatus(found);
    if (status) found.andWhere("g.status = :status", { status });
    return void response.json({ ...(await pageOfQuery(found, request.query)), statusCounts });
  }
  response.json(await dataSource.getRepository(Gift).find({ where: status ? { status } : {}, relations: { donor: true }, order: { createdAt: "DESC" }, take: 300 }));
});

adminGiftRoutes.get("/gifts/:id", read, async (request, response) => {
  response.json(await getGift(giftId(request)));
});

const statusSchema = z.object({ status: z.enum(giftStatuses), note: z.string().trim().max(500).optional().transform((v) => v || null), receivedQuantity: z.coerce.number().int().min(0).optional() });

adminGiftRoutes.post("/gifts/:id/status", write, async (request, response) => {
  const user = currentUser(request);
  const id = giftId(request);
  const input = parse(statusSchema, request.body);
  await changeGiftStatus(id, { ...input, userId: user.id });
  await audit({ userId: user.id, action: "update", entity: "gift", entityId: id, summary: `Gift marked ${input.status}${input.note ? `: ${input.note}` : ""}` });
  response.status(204).end();
});

const distributionSchema = z.object({
  quantity: z.coerce.number().int().min(1),
  recipient: z.string().trim().min(2).max(200),
  distributedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  note: z.string().trim().max(500).optional().transform((v) => v || null),
});

adminGiftRoutes.post("/gifts/:id/distributions", write, async (request, response) => {
  const user = currentUser(request);
  const id = giftId(request);
  const input = parse(distributionSchema, request.body);
  await distribute(id, { ...input, userId: user.id });
  await audit({ userId: user.id, action: "create", entity: "gift_distribution", entityId: id, summary: `Distributed ${input.quantity} to ${input.recipient}` });
  response.status(201).json({ ok: true });
});
