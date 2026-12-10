import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Donation, Settlement, SettlementItem } from "../../entities";
import { badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import { parseStatement } from "./statement";

const statementUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
const providers = ["mtn_momo", "airtel_money", "stripe"] as const;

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
  if (Math.abs(input.gross - input.fees - input.net) > 0.01) throw badRequest("Gross minus fees must equal net.", { net: "Gross − fees ≠ net" });
  const lines = request.file ? parseStatement(request.file.buffer.toString("utf8")) : [];

  const settlement = await dataSource.transaction(async (manager) => {
    const saved = await manager.save(manager.create(Settlement, {
      provider: input.provider, bankReference: input.bankReference, settledOn: input.settledOn, currency: input.currency,
      grossMinor: minor(input.gross, input.currency), feesMinor: minor(input.fees, input.currency), netMinor: minor(input.net, input.currency),
      note: input.note, createdBy: user.id,
    }));
    for (const line of lines) {
      const donation = await findDonation(line.reference);
      await manager.insert(SettlementItem, { settlementId: saved.id, externalReference: line.reference, amountMinor: minor(line.amount, input.currency), feeMinor: minor(line.fee, input.currency), donationId: donation?.id ?? null });
    }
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
