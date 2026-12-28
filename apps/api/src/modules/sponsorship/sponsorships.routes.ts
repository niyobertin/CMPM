import {
  sponsorshipInputSchema,
  sponsorshipStatuses,
  sponsorshipUpdateSchema,
} from "@cmp/shared/sponsorship-admin";
import { Router } from "express";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Donor, Sponsorship, Student } from "../../entities";
import { toCsv } from "@cmp/shared/csv";
import { badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import {
  allSponsorships,
  listSponsorships,
  readSponsorshipFilters,
  sponsorshipById,
} from "./admin-sponsors.service";
import { remindPastDue, remindSponsorship } from "./reminders";
import { newSponsorshipReference } from "./sponsor-profile.service";

const sponsorships = () => dataSource.getRepository(Sponsorship);
const donors = () => dataSource.getRepository(Donor);
const students = () => dataSource.getRepository(Student);

export const adminSponsorshipAgreementRoutes = Router();
const read = requirePermission("sponsorship:read");
const write = requirePermission("sponsorship:write");

function addOneMonth(date: Date): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  return next;
}

async function uniqueReference(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const reference = newSponsorshipReference();
    if (!(await sponsorships().existsBy({ reference }))) return reference;
  }
  throw new Error("Could not generate a unique sponsorship reference");
}

async function livePairExists(donorId: string, studentId: string, exceptId?: string): Promise<boolean> {
  const query = sponsorships().createQueryBuilder("s")
    .where("s.donor_id = :donorId AND s.student_id = :studentId AND s.status IN ('pending', 'active', 'paused')", { donorId, studentId });
  if (exceptId) query.andWhere("s.id <> :exceptId", { exceptId });
  return query.getExists();
}

adminSponsorshipAgreementRoutes.get("/sponsorships", read, async (request, response) => {
  response.json(await listSponsorships(readSponsorshipFilters(request.query)));
});

adminSponsorshipAgreementRoutes.get("/sponsorships.csv", read, async (request, response) => {
  const user = currentUser(request);
  const rows = await allSponsorships(readSponsorshipFilters(request.query));
  await audit({ userId: user.id, action: "export", entity: "sponsorship", summary: `Exported ${rows.length} sponsorships` });
  const header = [
    "reference", "child", "child_code", "sponsor", "sponsor_email", "account_type", "amount_minor", "currency",
    "frequency", "status", "payment_status", "started_at", "next_payment_at", "last_payment_at", "created_at",
  ];
  const lines = rows.map((row) => [
    row.reference, row.child.fullName, row.child.code, row.sponsor.name, row.sponsor.email, row.sponsor.accountType,
    row.amountMinor, row.currency, row.frequency, row.status, row.paymentStatus,
    row.startedAt ? new Date(row.startedAt).toISOString() : "",
    row.nextPaymentAt ? new Date(row.nextPaymentAt).toISOString() : "",
    row.lastPaymentAt ? new Date(row.lastPaymentAt).toISOString() : "",
    new Date(row.createdAt).toISOString(),
  ]);
  response.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-sponsorships.csv"' }).send(toCsv([header, ...lines]));
});

adminSponsorshipAgreementRoutes.get("/sponsorships/:id", read, async (request, response) => {
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsorship not found");
  const sponsorship = await sponsorshipById(id);
  const payments = await dataSource.query(
    `SELECT d.id, d.reference, d.amount_minor, d.currency, d.frequency, d.method, d.status, d.receipt_number, d.confirmed_at, d.created_at
     FROM donations d WHERE d.sponsorship_id = $1 ORDER BY d.created_at DESC`,
    [id],
  );
  response.json({
    sponsorship,
    payments: payments.map((row: Record<string, any>) => ({
      id: row.id,
      reference: row.reference,
      amountMinor: Number(row.amount_minor),
      currency: row.currency,
      frequency: row.frequency,
      method: row.method,
      status: row.status,
      receiptNumber: row.receipt_number,
      confirmedAt: row.confirmed_at,
      createdAt: row.created_at,
    })),
  });
});

adminSponsorshipAgreementRoutes.post("/sponsorships", write, async (request, response) => {
  const user = currentUser(request);
  const input = parse(sponsorshipInputSchema, request.body);
  const donor = await donors().findOneBy({ id: input.sponsorId });
  if (!donor) throw badRequest("Choose an existing sponsor.", { sponsorId: "Sponsor not found." });
  const student = await students().findOneBy({ id: input.studentId });
  if (!student) throw badRequest("Choose an existing child.", { studentId: "Child not found." });
  const liveStatuses = ["pending", "active", "paused"];
  if (liveStatuses.includes(input.status) && (await livePairExists(donor.id, student.id))) {
    throw badRequest("This sponsor already has a live sponsorship for this child.", { studentId: "A live sponsorship already exists." });
  }
  if (!donor.isSponsor) await donors().update(donor.id, { isSponsor: true });
  const startedAt = input.startedAt ?? (input.status === "active" ? new Date() : null);
  const nextPaymentAt = input.nextPaymentAt ?? (
    input.status === "active" && input.frequency === "monthly" ? addOneMonth(startedAt ?? new Date()) : null
  );
  const sponsorship = await sponsorships().save(sponsorships().create({
    reference: await uniqueReference(),
    donorId: donor.id,
    studentId: student.id,
    amountMinor: input.amountMinor,
    currency: input.currency,
    frequency: input.frequency,
    status: input.status,
    startedAt,
    nextPaymentAt,
    lastPaymentAt: null,
    notes: input.notes,
    createdBy: user.id,
  }));
  await audit({
    userId: user.id,
    action: "create",
    entity: "sponsorship",
    entityId: sponsorship.id,
    summary: `Created sponsorship ${sponsorship.reference} for ${student.fullName} (${sponsorName(donor)})`,
  });
  response.status(201).json(await sponsorshipById(sponsorship.id));
});

adminSponsorshipAgreementRoutes.patch("/sponsorships/:id", write, async (request, response) => {
  const user = currentUser(request);
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsorship not found");
  const before = await sponsorshipById(id);
  const input = parse(sponsorshipUpdateSchema, request.body);
  const sponsorship = await sponsorships().findOneBy({ id });
  if (!sponsorship) throw notFound("Sponsorship not found");
  if (input.status && !sponsorshipStatuses.includes(input.status)) throw badRequest("Choose a valid status.");
  if (input.status && ["pending", "active", "paused"].includes(input.status) && (await livePairExists(sponsorship.donorId, sponsorship.studentId, id))) {
    throw badRequest("This sponsor already has another live sponsorship for this child.");
  }
  if (input.amountMinor !== undefined) sponsorship.amountMinor = input.amountMinor;
  if (input.currency !== undefined) sponsorship.currency = input.currency;
  if (input.frequency !== undefined) sponsorship.frequency = input.frequency;
  if (input.status !== undefined) sponsorship.status = input.status;
  if (input.startedAt !== undefined) sponsorship.startedAt = input.startedAt;
  if (input.nextPaymentAt !== undefined) sponsorship.nextPaymentAt = input.nextPaymentAt;
  if (input.notes !== undefined) sponsorship.notes = input.notes;
  if (sponsorship.status === "active" && !sponsorship.startedAt) sponsorship.startedAt = new Date();
  if (sponsorship.status === "active" && sponsorship.frequency === "monthly" && !sponsorship.nextPaymentAt) {
    sponsorship.nextPaymentAt = addOneMonth(sponsorship.startedAt ?? sponsorship.lastPaymentAt ?? new Date());
  }
  if (["cancelled", "archived", "completed"].includes(sponsorship.status)) sponsorship.nextPaymentAt = null;
  await sponsorships().save(sponsorship);
  await audit({
    userId: user.id,
    action: "update",
    entity: "sponsorship",
    entityId: sponsorship.id,
    summary: `Updated sponsorship ${sponsorship.reference}${before.status !== sponsorship.status ? ` (${before.status} → ${sponsorship.status})` : ""}`,
  });
  response.json(await sponsorshipById(sponsorship.id));
});

adminSponsorshipAgreementRoutes.post("/sponsorships/reminders", write, async (request, response) => {
  const result = await remindPastDue();
  await audit({ userId: currentUser(request).id, action: "update", entity: "sponsorship", summary: `Sent ${result.sent} past-due reminder(s), skipped ${result.skipped}` });
  response.json(result);
});

adminSponsorshipAgreementRoutes.post("/sponsorships/:id/reminder", write, async (request, response) => {
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsorship not found");
  const row = await remindSponsorship(id);
  await audit({ userId: currentUser(request).id, action: "update", entity: "sponsorship", entityId: row.id, summary: `Sent a payment reminder for ${row.reference}` });
  response.status(204).end();
});

/** Archival instead of deletion: financial history stays intact. */
adminSponsorshipAgreementRoutes.delete("/sponsorships/:id", write, async (request, response) => {
  const user = currentUser(request);
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound("Sponsorship not found");
  const sponsorship = await sponsorshipById(id);
  await sponsorships().update(sponsorship.id, { status: "archived", nextPaymentAt: null });
  await audit({ userId: user.id, action: "update", entity: "sponsorship", entityId: sponsorship.id, summary: `Archived sponsorship ${sponsorship.reference} (history kept)` });
  response.status(204).end();
});

function sponsorName(donor: Donor): string {
  return donor.organization ?? donor.name;
}
