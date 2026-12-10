import type { GiftStatus } from "@cmp/shared/enums";
import type { EntityManager } from "typeorm";
import type { GiftInput } from "@cmp/shared/donations/gift-validation";
import { dataSource } from "../../data-source";
import { Donor, Gift, GiftDistribution, GiftEvent, Notification } from "../../entities";
import { badRequest, notFound } from "../../lib/http";
import { findOrCreateDonor } from "../donations/donors";
import { newReference } from "../donations/tokens";
import { giftEmail, type GiftEmailStep } from "../email/gift-emails";

const emailedSteps: readonly GiftStatus[] = ["offered", "approved", "received", "declined"];

/** Tells the giver about this step by email (once per step; nothing when they left no email). */
async function queueGiftEmail(manager: EntityManager, gift: Gift, step: GiftStatus): Promise<void> {
  if (!emailedSteps.includes(step)) return;
  const donor = await manager.getRepository(Donor).findOneBy({ id: gift.donorId });
  if (!donor?.email) return;
  const payload = giftEmail(step as GiftEmailStep, { ...gift, name: donor.organization ?? donor.name });
  await manager.createQueryBuilder().insert().into(Notification)
    .values({ channel: "email", kind: "email", dedupeKey: `gift:${gift.id}:${step}:email`, recipient: donor.email, payload })
    .orIgnore().execute();
}

const gifts = () => dataSource.getRepository(Gift);

/** Records a gift offer from the public form. */
export async function createGift(input: GiftInput, locale: string): Promise<Gift> {
  return dataSource.transaction(async (manager) => {
    const donor = await findOrCreateDonor(manager, {
      type: input.organization ? "organization" : "individual",
      name: input.name,
      organization: input.organization,
      email: input.email,
      phone: input.phone,
      locale,
    });
    const gift = manager.create(Gift, {
      reference: newReference("GIFT"),
      donorId: donor.id,
      category: input.category,
      description: input.description,
      quantity: input.quantity,
      unit: input.unit,
      estimatedValueMinor: input.estimatedValue === null ? null : Math.round(input.estimatedValue),
      intendedFor: input.intendedFor,
      delivery: input.delivery,
      locale,
    });
    await manager.save(gift);
    await manager.insert(GiftEvent, { giftId: gift.id, status: "offered", note: "Offer submitted on the website" });
    await queueGiftEmail(manager, gift, "offered");
    return gift;
  });
}

export async function getGift(id: string) {
  const gift = await gifts().findOne({ where: { id }, relations: { donor: true } });
  if (!gift) throw notFound("Gift not found");
  const [events, distributions] = await Promise.all([
    dataSource.getRepository(GiftEvent).find({ where: { giftId: id }, order: { createdAt: "ASC" } }),
    dataSource.getRepository(GiftDistribution).find({ where: { giftId: id }, order: { distributedOn: "ASC", createdAt: "ASC" } }),
  ]);
  const distributed = distributions.reduce((sum, d) => sum + d.quantity, 0);
  return { ...gift, events, distributions, distributed, remaining: gift.receivedQuantity - distributed };
}

const transitions: Record<GiftStatus, GiftStatus[]> = {
  offered: ["approved", "declined"],
  approved: ["received", "declined"],
  received: ["closed"],
  declined: [],
  closed: [],
};

type StatusInput = { status: GiftStatus; note: string | null; receivedQuantity?: number; userId: string };

/** Moves a gift through offered → approved → received → closed (or declined), with history. */
export async function changeGiftStatus(id: string, input: StatusInput): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const gift = await manager.getRepository(Gift).findOne({ where: { id }, lock: { mode: "pessimistic_write" } });
    if (!gift) throw notFound("Gift not found");
    if (!transitions[gift.status].includes(input.status)) throw badRequest(`An ${gift.status} gift can't become ${input.status}.`);
    if (input.status === "received") {
      if (!input.receivedQuantity || input.receivedQuantity < 1) throw badRequest("Enter how many were received.", { receivedQuantity: "Required" });
      Object.assign(gift, { receivedQuantity: input.receivedQuantity, receivedAt: new Date() });
    }
    gift.status = input.status;
    await manager.save(gift);
    await manager.insert(GiftEvent, { giftId: id, status: input.status, note: input.note, userId: input.userId });
    await queueGiftEmail(manager, gift, input.status);
  });
}

type DistributionInput = { quantity: number; recipient: string; distributedOn: string; note: string | null; userId: string };

/** Records items handed out; never more than what remains in stock. */
export async function distribute(id: string, input: DistributionInput): Promise<void> {
  await dataSource.transaction(async (manager) => {
    const gift = await manager.getRepository(Gift).findOne({ where: { id }, lock: { mode: "pessimistic_write" } });
    if (!gift) throw notFound("Gift not found");
    if (gift.status !== "received") throw badRequest("Only received gifts can be distributed.");
    const { sum } = await manager.getRepository(GiftDistribution).createQueryBuilder("d").select("coalesce(sum(d.quantity), 0)::int", "sum").where("d.gift_id = :id", { id }).getRawOne();
    const remaining = gift.receivedQuantity - sum;
    if (input.quantity > remaining) throw badRequest(`Only ${remaining} ${gift.unit} left to distribute.`, { quantity: `Max ${remaining}` });
    await manager.insert(GiftDistribution, { giftId: id, ...input });
  });
}
