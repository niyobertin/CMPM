import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Allocation, AuditLog, ChildMessage, Donation, Donor, ProgressReport, StudentDocument } from "../../entities";
import { HttpError, badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import { availableFundRwf } from "./funding";
import { findStudent } from "./students.service";

const DOCUMENT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const documentUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

function ids(request: Parameters<typeof param>[0], child?: string) {
  const id = param(request, "id");
  const childId = child ? param(request, child) : "";
  if (!isUuid(id) || (child && !isUuid(childId))) throw notFound();
  return { id, childId };
}

/** Allocations, school progress and private documents for one child (staff only). */
export const adminRecordRoutes = Router();
const read = requirePermission("sponsorship:read");
const write = requirePermission("sponsorship:write");
const finance = requirePermission("donations:write");

adminRecordRoutes.get("/students/:id/records", read, async (request, response) => {
  const { id } = ids(request);
  const [allocations, progress, documents, available] = await Promise.all([
    dataSource.getRepository(Allocation).find({ where: { studentId: id }, order: { createdAt: "DESC" } }),
    dataSource.getRepository(ProgressReport).find({ where: { studentId: id }, order: { createdAt: "DESC" } }),
    dataSource.getRepository(StudentDocument).find({ where: { studentId: id }, order: { createdAt: "DESC" } }),
    availableFundRwf(),
  ]);
  response.json({ allocations, progress, documents, fundAvailableRwf: available });
});

/** Letters from sponsors to this child, newest first (reading the list does not mark them read). */
adminRecordRoutes.get("/students/:id/letters", read, async (request, response) => {
  const { id } = ids(request);
  const rows = await dataSource.getRepository(ChildMessage).createQueryBuilder("l")
    .innerJoin(Donor, "d", "d.id = l.donor_id")
    .select(["l.id AS id", "l.subject AS subject", "l.status AS status", "l.created_at AS \"createdAt\"", "l.delivered_at AS \"deliveredAt\""])
    .addSelect("COALESCE(d.organization, d.name)", "sponsorName")
    .where("l.student_id = :id", { id }).orderBy("l.created_at", "DESC").limit(100).getRawMany();
  response.json(rows);
});

type ActivityItem = { id: string; kind: "profile" | "document" | "fund" | "payment" | "letter"; summary: string; at: Date; by: string | null };

/** One timeline for a child: audit entries about them, confirmed payments and letters received. Reuses the audit log, adds no table. */
adminRecordRoutes.get("/students/:id/activity", read, async (request, response) => {
  const { id } = ids(request);
  const [logs, payments, letters] = await Promise.all([
    dataSource.getRepository(AuditLog).find({ where: { entityId: id }, relations: { user: true }, order: { createdAt: "DESC" }, take: 100 }),
    dataSource.getRepository(Donation).find({ where: { studentId: id, status: "succeeded" }, relations: { donor: true }, order: { createdAt: "DESC" }, take: 100 }),
    dataSource.getRepository(ChildMessage).find({ where: { studentId: id }, order: { createdAt: "DESC" }, take: 100 }),
  ]);
  const kindOf = (entity: string): ActivityItem["kind"] => (entity === "student_document" ? "document" : entity === "allocation" ? "fund" : "profile");
  const items: ActivityItem[] = [
    ...logs.map((l) => ({ id: `a${l.id}`, kind: kindOf(l.entity), summary: l.summary, at: l.createdAt, by: l.user?.name ?? null })),
    ...payments.map((d) => ({ id: `p${d.id}`, kind: "payment" as const, summary: `Payment received (${d.reference})`, at: d.confirmedAt ?? d.createdAt, by: null })),
    ...letters.map((m) => ({ id: `l${m.id}`, kind: "letter" as const, summary: `Letter received: ${m.subject}`, at: m.createdAt, by: null })),
  ];
  response.json(items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 100));
});

const allocationSchema = z.object({ amount: z.coerce.number().int().min(100, "Enter an amount in RWF."), note: z.string().trim().min(3, "Say what it pays for.").max(300) });

/** Finance moves money from the general sponsorship fund to this child; never more than the fund holds. */
adminRecordRoutes.post("/students/:id/allocations", finance, async (request, response) => {
  const user = currentUser(request);
  const student = await findStudent(ids(request).id);
  const { amount, note } = parse(allocationSchema, request.body);
  await dataSource.transaction(async (manager) => {
    await manager.query("SELECT pg_advisory_xact_lock(4242)"); // one allocation at a time
    const available = await availableFundRwf();
    if (amount > available) throw badRequest(`The fund has RWF ${available.toLocaleString("en")} available.`, { amount: "More than the fund holds." });
    await manager.insert(Allocation, { studentId: student.id, amountMinor: amount, note, createdBy: user.id });
  });
  await audit({ userId: user.id, action: "create", entity: "allocation", entityId: student.id, summary: `Allocated RWF ${amount} from the sponsorship fund to ${student.fullName}: ${note}` });
  response.status(201).json({ ok: true });
});

const progressSchema = z.object({
  term: z.string().trim().min(2, "Which term?").max(60),
  average: z.union([z.coerce.number().min(0).max(100), z.literal("")]).optional().transform((v) => (v === "" || v === undefined ? null : String(v))),
  position: z.string().trim().max(60).default(""),
  attendance: z.string().trim().max(60).default(""),
  comment: z.string().trim().max(2000).default(""),
});

adminRecordRoutes.post("/students/:id/progress", write, async (request, response) => {
  const user = currentUser(request);
  const student = await findStudent(ids(request).id);
  await dataSource.getRepository(ProgressReport).insert({ ...parse(progressSchema, request.body), studentId: student.id, createdBy: user.id });
  response.status(201).json({ ok: true });
});

adminRecordRoutes.delete("/students/:id/progress/:reportId", write, async (request, response) => {
  const { id, childId } = ids(request, "reportId");
  await dataSource.getRepository(ProgressReport).delete({ id: childId, studentId: id });
  response.status(204).end();
});

adminRecordRoutes.post("/students/:id/documents", write, documentUpload.single("file"), async (request, response) => {
  const user = currentUser(request);
  const student = await findStudent(ids(request).id);
  const file = request.file;
  if (!file || !DOCUMENT_TYPES.includes(file.mimetype)) throw badRequest("Upload a PDF or a photo (JPG, PNG, WebP), up to 5 MB.");
  const kind = z.enum(["report_card", "consent_form", "identity", "other"]).catch("other").parse(request.body.kind);
  await dataSource.getRepository(StudentDocument).insert({ studentId: student.id, name: file.originalname.slice(0, 160), kind, contentType: file.mimetype, size: file.size, data: file.buffer, uploadedBy: user.id });
  await audit({ userId: user.id, action: "upload", entity: "student_document", entityId: student.id, summary: `Uploaded ${kind.replace("_", " ")} for ${student.fullName}` });
  response.status(201).json({ ok: true });
});

/** Downloads are audited: these files may contain personal data about minors. */
adminRecordRoutes.get("/students/:id/documents/:documentId", read, async (request, response) => {
  const user = currentUser(request);
  const { id, childId } = ids(request, "documentId");
  const document = await dataSource.getRepository(StudentDocument).createQueryBuilder("d").addSelect("d.data").where("d.id = :childId AND d.student_id = :id", { childId, id }).getOne();
  if (!document) throw new HttpError(404, "Document not found");
  await audit({ userId: user.id, action: "export", entity: "student_document", entityId: document.id, summary: `Downloaded ${document.name}` });
  response.set({ "Content-Type": document.contentType, "Content-Disposition": `attachment; filename="${encodeURIComponent(document.name)}"`, "Cache-Control": "no-store" }).send(document.data);
});

adminRecordRoutes.delete("/students/:id/documents/:documentId", write, async (request, response) => {
  const user = currentUser(request);
  const { id, childId } = ids(request, "documentId");
  await dataSource.getRepository(StudentDocument).delete({ id: childId, studentId: id });
  await audit({ userId: user.id, action: "delete", entity: "student_document", entityId: childId, summary: "Deleted a student document" });
  response.status(204).end();
});
