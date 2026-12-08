import { Router } from "express";
import type { EntityManager } from "typeorm";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Donation, Settlement, SettlementItem } from "../../entities";
import { badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import { parseStatement, type StatementLine } from "./statement";

const statementUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
const providers = ["mtn_momo", "airtel_money", "paypal"] as const;

export type ItemStatus = "matched" | "amount_differs" | "no_donation";

/** Finds the donation for a statement line: by provider transaction id first, then by our CMP reference. */
async function findDonation(reference: string): Promise<Donation | null> {
  return dataSource.getRepository(Donation).findOne({ where: [{ providerReference: reference }, { reference }] });
}

async function itemStatus(item: SettlementItem): Promise<{ status: ItemStatus; donation: Donation | null }> {
  if (!item.donationId) return { status: "no_donation", donation: null };
  const donation = await dataSource.getRepository(Donation).findOneBy({ id: item.donationId });
  if (!donation) return { status: "no_donation", donation: null };
  return { status: donation.amountMinor === item.amountMinor && donation.status === "succeeded" ? "matched" : "amount_differs", donation };
}

const settlementSchema = z.object({
  provider: z.enum(providers),
  bankReference: z.string().trim().min(2, "Enter the bank statement reference.").max(120),
  settledOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose the settlement date."),
  currency: z.enum(["RWF", "USD"]),
  gross: z.coerce.number().min(0, "Enter the gross amount."),
  fees: z.coerce.number().min(0).default(0),
  net: z.coerce.number().min(0, "Enter the net amount received."),
  note: z.string().trim().max(500).default(""),
});

const minor = (amount: number, currency: string) => Math.round(amount * (currency === "RWF" ? 1 : 100));

/** Saves statement lines for a settlement, matching each to a donation where possible. */
async function importLines(manager: EntityManager, settlementId: string, lines: StatementLine[], currency: string): Promise<void> {
  for (const line of lines) {
    const donation = await findDonation(line.reference);
    await manager.insert(SettlementItem, { settlementId, externalReference: line.reference, amountMinor: minor(line.amount, currency), feeMinor: minor(line.fee, currency), donationId: donation?.id ?? null });
  }
}

function checkTotals(input: { gross: number; fees: number; net: number }): void {
  if (Math.abs(input.gross - input.fees - input.net) > 0.01) throw badRequest("Gross minus fees must equal net.", { net: "Gross − fees ≠ net" });
}

async function findSettlement(id: string): Promise<Settlement> {
  const settlement = isUuid(id) ? await dataSource.getRepository(Settlement).findOneBy({ id }) : null;
  if (!settlement) throw notFound("Settlement not found");
  return settlement;
}

export const adminSettlementRoutes = Router();
const read = requirePermission("donations:read");
const write = requirePermission("donations:write");

adminSettlementRoutes.get("/settlements", read, async (_request, response) => {
  const rows = await dataSource.query(
    `SELECT s.*, count(i.id)::int AS items, count(i.donation_id)::int AS linked, coalesce(sum(i.amount_minor), 0)::int AS lines_total
     FROM settlements s LEFT JOIN settlement_items i ON i.settlement_id = s.id GROUP BY s.id ORDER BY s.settled_on DESC`,
  );
  response.json(rows);
});

/** Records a settlement and (optionally) its statement lines from a CSV file, matching each line to a donation. */
adminSettlementRoutes.post("/settlements", write, statementUpload.single("file"), async (request, response) => {
  const user = currentUser(request);
  const input = parse(settlementSchema, request.body);
  checkTotals(input);
  const lines = request.file ? parseStatement(request.file.buffer.toString("utf8")) : [];

  const settlement = await dataSource.transaction(async (manager) => {
    const saved = await manager.save(manager.create(Settlement, {
      provider: input.provider, bankReference: input.bankReference, settledOn: input.settledOn, currency: input.currency,
      grossMinor: minor(input.gross, input.currency), feesMinor: minor(input.fees, input.currency), netMinor: minor(input.net, input.currency),
      note: input.note, createdBy: user.id,
    }));
    await importLines(manager, saved.id, lines, input.currency);
    return saved;
  });
  await audit({ userId: user.id, action: "create", entity: "settlement", entityId: settlement.id, summary: `Recorded ${input.provider} settlement ${input.bankReference} with ${lines.length} lines` });
  response.status(201).json({ id: settlement.id, lines: lines.length });
});

adminSettlementRoutes.get("/settlements/:id", read, async (request, response) => {
  const id = param(request, "id");
  const settlement = isUuid(id) ? await dataSource.getRepository(Settlement).findOneBy({ id }) : null;
  if (!settlement) throw notFound();
  const items = await dataSource.getRepository(SettlementItem).find({ where: { settlementId: id } });
  const checked = await Promise.all(items.map(async (item) => {
    const { status, donation } = await itemStatus(item);
    return { ...item, status, donation: donation && { id: donation.id, reference: donation.reference, amountMinor: donation.amountMinor, status: donation.status } };
  }));
  const linesTotal = items.reduce((sum, item) => sum + item.amountMinor, 0);
  response.json({ ...settlement, items: checked, linesTotal, difference: settlement.grossMinor - linesTotal });
});

/** Corrects a settlement's details; a new statement file (if sent) replaces all its lines and matches them again. */
adminSettlementRoutes.put("/settlements/:id", write, statementUpload.single("file"), async (request, response) => {
  const user = currentUser(request);
  const settlement = await findSettlement(param(request, "id"));
  const input = parse(settlementSchema, request.body);
  checkTotals(input);
  const lines = request.file ? parseStatement(request.file.buffer.toString("utf8")) : null;
  await dataSource.transaction(async (manager) => {
    Object.assign(settlement, {
      provider: input.provider, bankReference: input.bankReference, settledOn: input.settledOn, currency: input.currency,
      grossMinor: minor(input.gross, input.currency), feesMinor: minor(input.fees, input.currency), netMinor: minor(input.net, input.currency), note: input.note,
    });
    await manager.save(settlement);
    if (!lines) return;
    await manager.delete(SettlementItem, { settlementId: settlement.id });
    await importLines(manager, settlement.id, lines, input.currency);
  });
  const what = lines ? ` and replaced its statement (${lines.length} lines)` : "";
  await audit({ userId: user.id, action: "update", entity: "settlement", entityId: settlement.id, summary: `Corrected settlement ${settlement.bankReference}${what}` });
  response.json({ id: settlement.id, lines: lines?.length ?? null });
});

/** Removes a settlement recorded by mistake, with all its lines (the donations themselves are untouched). */
adminSettlementRoutes.delete("/settlements/:id", write, async (request, response) => {
  const user = currentUser(request);
  const settlement = await findSettlement(param(request, "id"));
  await dataSource.getRepository(Settlement).delete(settlement.id);
  await audit({ userId: user.id, action: "delete", entity: "settlement", entityId: settlement.id, summary: `Deleted ${settlement.provider} settlement ${settlement.bankReference}` });
  response.status(204).end();
});

const linkSchema = z.object({ donationReference: z.string().trim().max(120).nullable() });

/** Links a statement line to a donation by hand (by CMP or provider reference), or unlinks it with null. */
adminSettlementRoutes.patch("/settlements/:id/items/:itemId", write, async (request, response) => {
  const user = currentUser(request);
  const settlement = await findSettlement(param(request, "id"));
  const itemId = param(request, "itemId");
  const item = isUuid(itemId) ? await dataSource.getRepository(SettlementItem).findOneBy({ id: itemId, settlementId: settlement.id }) : null;
  if (!item) throw notFound("Statement line not found");
  const { donationReference } = parse(linkSchema, request.body);
  let donation: Donation | null = null;
  if (donationReference) {
    donation = await findDonation(donationReference);
    if (!donation) throw badRequest("No donation has that reference.", { donationReference: "No donation has that reference." });
    if (donation.currency !== settlement.currency) throw badRequest(`That donation is in ${donation.currency}, this settlement is in ${settlement.currency}.`, { donationReference: "Different currency." });
    const elsewhere = await dataSource.getRepository(SettlementItem).findOne({ where: { donationId: donation.id }, relations: { settlement: true } });
    if (elsewhere && elsewhere.id !== item.id) throw badRequest(`That donation is already on settlement ${elsewhere.settlement.bankReference}.`, { donationReference: "Already on another statement line." });
  }
  item.donationId = donation?.id ?? null;
  await dataSource.getRepository(SettlementItem).save(item);
  const summary = donation ? `Linked line ${item.externalReference} to ${donation.reference}` : `Unlinked line ${item.externalReference}`;
  await audit({ userId: user.id, action: "update", entity: "settlement", entityId: settlement.id, summary: `${summary} (settlement ${settlement.bankReference})` });
  response.status(204).end();
});

/** Confirmed collections not yet in any settlement (money we expect the provider to pay out). */
adminSettlementRoutes.get("/reconciliation/outstanding", read, async (_request, response) => {
  const rows = await dataSource.query(
    `SELECT d.id, d.reference, d.provider, d.provider_reference, d.amount_minor, d.currency, d.confirmed_at
     FROM donations d
     WHERE d.status = 'succeeded' AND d.is_test = false
       AND NOT EXISTS (SELECT 1 FROM settlement_items i WHERE i.donation_id = d.id)
     ORDER BY d.confirmed_at`,
  );
  response.json(rows);
});
