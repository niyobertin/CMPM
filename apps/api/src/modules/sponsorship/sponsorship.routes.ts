import { viewChildren } from "./children-view";
import { studentSchema } from "@cmp/shared/sponsorship";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { toCsv } from "@cmp/shared/csv";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { Donation, SponsorAccount, Sponsorship, Student, StudentUpdate } from "../../entities";
import { badRequest, isUuid, notFound, param, parse } from "../../lib/http";
import { checkImage, imageUpload } from "../media/media.routes";
import { removeImage, storeImage } from "../media/storage";
import { notifySponsorsOfUpdate } from "../notifications/sponsor-events";
import { availableFundRwf, generalFund } from "./funding";
import { readStudentWorkbook, templateWorkbook } from "./import";
import { createStudent, findStudent, setPublished, studentsWithFunding, updateStudent } from "./students.service";

const students = () => dataSource.getRepository(Student);
const updates = () => dataSource.getRepository(StudentUpdate);
const spreadsheet = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

function studentId(request: Parameters<typeof param>[0]): string {
  const id = param(request, "id");
  if (!isUuid(id)) throw notFound();
  return id;
}

// ---------- Public ----------

export const publicSponsorshipRoutes = Router();

const MAX_CHILD_AGE = 30;

/** Age this year from the birth year staff entered; null when unknown or not believable (e.g. a future year). */
export function ageFrom(birthYear: number | null, year = new Date().getFullYear()): number | null {
  if (!birthYear) return null;
  const age = year - birthYear;
  return age >= 0 && age <= MAX_CHILD_AGE ? age : null;
}

/** Exact age from the date of birth (YYYY-MM-DD) when staff recorded one, otherwise from the birth year. */
export function ageOf(student: { dateOfBirth: string | null; birthYear: number | null }, today = new Date()): number | null {
  if (!student.dateOfBirth) return ageFrom(student.birthYear, today.getFullYear());
  const [year, month, day] = student.dateOfBirth.split("-").map(Number);
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
  return age >= 0 && age <= MAX_CHILD_AGE ? age : null;
}

/** What a child says about themselves: shown on the public page with the guardian's consent. Family details never leave staff screens. */
const aboutFields = ({ favoriteSubject, favoriteColour, favoriteFood, favoriteGame, dream }: Student) => ({ favoriteSubject, favoriteColour, favoriteFood, favoriteGame, dream });

/** Public codes are 6–20 lowercase letters and digits (see newCode); anything else is not a child. */
const isStudentCode = (code: string) => /^[a-z0-9]{6,20}$/.test(code);

/** A child's public page: only with guardian consent and when published. */
publicSponsorshipRoutes.get("/students/:code", async (request, response) => {
  const requested = param(request, "code");
  if (!isStudentCode(requested)) throw notFound();
  const student = await students().findOneBy({ code: requested, published: true, consent: true });
  if (!student) throw notFound();
  const [withFunding] = await studentsWithFunding([student]);
  const news = await updates().find({ where: { studentId: student.id }, order: { createdAt: "DESC" }, take: 10 });
  const { id, code, fullName, className, location, background, goalMinor, photoUrl, funding } = withFunding;
  response.json({ id, code, fullName, age: ageOf(withFunding), className, location, background, ...aboutFields(withFunding), goalMinor, photoUrl, funding, updates: news.map(({ id: uid, title, body, createdAt }) => ({ id: uid, title, body, createdAt })) });
});

/** Children shown on the public Sponsor page: published, with guardian consent; those still needing help first. */
publicSponsorshipRoutes.get("/students", async (_request, response) => {
  const list = await studentsWithFunding(await students().find({ where: { published: true, consent: true }, order: { createdAt: "DESC" } }));
  const order = { needs_sponsor: 0, partial: 1, funded: 2 };
  response.json(
    list
      .filter((student) => student.funding.available)
      .sort((a, b) => order[a.funding.status] - order[b.funding.status] || (b.goalMinor - b.funding.received) - (a.goalMinor - a.funding.received))
      .map((student) => {
        const { id, code, fullName, className, location, background, goalMinor, photoUrl, funding } = student;
        return { id, code, fullName, age: ageOf(student), className, location, background, goalMinor, photoUrl, funding };
      }),
  );
});

publicSponsorshipRoutes.get("/sponsorship/fund", async (_request, response) => {
  response.json(await generalFund());
});

// ---------- Staff ----------

export const adminSponsorshipRoutes = Router();
const read = requirePermission("sponsorship:read");
const write = requirePermission("sponsorship:write");

adminSponsorshipRoutes.get("/students", read, async (request, response) => {
  const list = await studentsWithFunding(await students().find({ order: { createdAt: "DESC" } }));
  if (request.query.pages) response.locals.lists = { matching: viewChildren(list, request.query) };
  const sum = (status: string) => list.filter((s) => s.funding.status === status).length;
  response.json({
    students: list,
    stats: {
      total: list.length,
      needsSponsor: sum("needs_sponsor"),
      partial: sum("partial"),
      funded: sum("funded"),
      published: list.filter((s) => s.published).length,
      receivedUsd: list.reduce((total, s) => total + s.funding.received, 0),
      monthlyUsd: list.reduce((total, s) => total + s.goalMinor, 0),
    },
    generalFund: await generalFund(),
    fundAvailableRwf: await availableFundRwf(),
  });
});

/** Every child's directory row as a CSV, so staff can work in a spreadsheet. The export is audited. */
adminSponsorshipRoutes.get("/students.csv", read, async (request, response) => {
  const user = currentUser(request);
  const list = await studentsWithFunding(await students().find({ order: { createdAt: "DESC" } }));
  await audit({ userId: user.id, action: "export", entity: "student", summary: `Exported ${list.length} children` });
  const status = { needs_sponsor: "Available", partial: "Pending", funded: "Sponsored" } as const;
  const header = ["name", "age", "date of birth", "birth year", "gender", "school", "grade", "location", "father", "mother", "siblings", "family information", "favorite subject", "favorite colour", "favorite food", "favorite game", "dream", "monthly amount (USD)", "received (USD)", "sponsorship", "public on website"];
  const lines = list.map((s) => [s.fullName, ageOf(s), s.dateOfBirth, s.birthYear, s.gender, s.school, s.className, s.location, s.fatherName, s.motherName, s.siblings, s.familyInfo, s.favoriteSubject, s.favoriteColour, s.favoriteFood, s.favoriteGame, s.dream, s.goalMinor / 100, s.funding.received / 100, status[s.funding.status], s.published && s.consent]);
  response.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-children.csv"' }).send(toCsv([header, ...lines]));
});

adminSponsorshipRoutes.get("/students/template.xlsx", read, async (_request, response) => {
  response.set({ "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="cmp-students-template.xlsx"' }).send(await templateWorkbook());
});

/** Rows from a register as staff see them before saving: the parsed children plus anything that was skipped or left out. Nothing is stored. */
adminSponsorshipRoutes.post("/students/import/preview", write, spreadsheet.single("file"), async (request, response) => {
  if (!request.file || !/\.xlsx$/i.test(request.file.originalname)) throw badRequest("Upload the filled-in .xlsx file.");
  const defaultAmount = Number(request.body?.monthlyAmountUsd) || 0;
  const { students: rows, errors, warnings } = await readStudentWorkbook(request.file.buffer);
  response.json({
    children: rows.map(({ row, input }) => ({ row, ...input, monthlyAmountUsd: input.monthlyAmountUsd || defaultAmount || "" })),
    errors,
    warnings,
  });
});

const MAX_IMPORT = 500;

/** Saves the (possibly edited) rows from the preview. Each row is validated on its own, so one bad row doesn't block the rest. */
adminSponsorshipRoutes.post("/students/import/commit", write, async (request, response) => {
  const user = currentUser(request);
  const rows: unknown = request.body?.children;
  if (!Array.isArray(rows) || rows.length === 0) throw badRequest("There are no children to save.");
  if (rows.length > MAX_IMPORT) throw badRequest(`Save at most ${MAX_IMPORT} children at a time.`);
  const created: { id: string; fullName: string; code: string; published: boolean }[] = [];
  const errors: { row: number; message: string }[] = [];
  for (const [index, item] of rows.entries()) {
    const row = typeof item?.row === "number" ? item.row : index + 1;
    const result = studentSchema.safeParse(item);
    if (!result.success) {
      errors.push({ row, message: result.error.issues[0].message });
      continue;
    }
    // Published only counts with guardian consent, as everywhere else.
    const student = await createStudent({ ...result.data, published: result.data.published && result.data.consent }, user.id);
    created.push({ id: student.id, fullName: student.fullName, code: student.code, published: student.published && student.consent });
  }
  await audit({ userId: user.id, action: "import", entity: "student", summary: `Saved ${created.length} students from an import preview (${errors.length} rows not saved)` });
  response.status(201).json({ created, errors });
});

adminSponsorshipRoutes.post("/students/import", write, spreadsheet.single("file"), async (request, response) => {
  const user = currentUser(request);
  if (!request.file || !/\.xlsx$/i.test(request.file.originalname)) throw badRequest("Upload the filled-in .xlsx file.");
  // Registers often have no amount column, so the form asks for one monthly amount that applies to every child without their own.
  const defaultAmount = Number(request.body?.monthlyAmountUsd) || 0;
  const { students: rows, errors, warnings } = await readStudentWorkbook(request.file.buffer);
  const created = [];
  for (const { row, input } of rows) {
    const result = studentSchema.safeParse({ ...input, monthlyAmountUsd: input.monthlyAmountUsd || defaultAmount });
    if (!result.success) errors.push({ row, message: result.error.issues[0].message });
    else created.push(await createStudent(result.data, user.id));
  }
  await audit({ userId: user.id, action: "import", entity: "student", summary: `Imported ${created.length} students from ${request.file.originalname} (${errors.length} rows skipped)` });
  const byRow = (a: { row: number }, b: { row: number }) => a.row - b.row;
  response.status(201).json({ created: created.length, errors: errors.sort(byRow), warnings: warnings.sort(byRow) });
});

adminSponsorshipRoutes.post("/students", write, async (request, response) => {
  const user = currentUser(request);
  const student = await createStudent(parse(studentSchema, request.body), user.id);
  await audit({ userId: user.id, action: "create", entity: "student", entityId: student.id, summary: `Added student ${student.fullName}` });
  response.status(201).json(student);
});

adminSponsorshipRoutes.get("/students/:id", read, async (request, response) => {
  const ref = param(request, "id");
  const found = isUuid(ref) ? await findStudent(ref) : await students().findOneBy({ code: ref });
  if (!found) throw notFound("Student not found");
  const [student] = await studentsWithFunding([found]);
  const [news, contributions] = await Promise.all([
    updates().find({ where: { studentId: student.id }, order: { createdAt: "DESC" } }),
    dataSource.getRepository(Donation).find({ where: { studentId: student.id }, relations: { donor: true }, order: { createdAt: "DESC" } }),
  ]);
  const registered = await registeredEmails(contributions.map((d) => d.donor?.email));
  response.json({ ...student, updates: news, contributions: contributions.map((d) => ({ ...d, registeredSponsor: !!d.donor?.email && registered.has(d.donor.email.toLowerCase()) })) });
});

/** Which of these donor emails belong to a sponsor portal account (the rest are guests). */
async function registeredEmails(emails: (string | null | undefined)[]): Promise<Set<string>> {
  const list = [...new Set(emails.filter((e): e is string => !!e).map((e) => e.toLowerCase()))];
  if (list.length === 0) return new Set();
  const rows = await dataSource.getRepository(SponsorAccount).createQueryBuilder("a").select("lower(a.email)", "email").where("lower(a.email) IN (:...list)", { list }).getRawMany<{ email: string }>();
  return new Set(rows.map((r) => r.email));
}

adminSponsorshipRoutes.put("/students/:id", write, async (request, response) => {
  const user = currentUser(request);
  const student = await updateStudent(studentId(request), parse(studentSchema, request.body));
  await audit({ userId: user.id, action: "update", entity: "student", entityId: student.id, summary: `Updated student ${student.fullName}${student.published ? " (public link on)" : ""}` });
  response.json(student);
});

adminSponsorshipRoutes.patch("/students/:id/visibility", write, async (request, response) => {
  const user = currentUser(request);
  const { published } = parse(z.object({ published: z.boolean() }), request.body);
  const student = await setPublished(studentId(request), published);
  await audit({ userId: user.id, action: "update", entity: "student", entityId: student.id, summary: `${published ? "Showed" : "Hid"} ${student.fullName} on the public site` });
  response.json({ id: student.id, published: student.published });
});

adminSponsorshipRoutes.delete("/students/:id", write, async (request, response) => {
  const user = currentUser(request);
  const student = await findStudent(studentId(request));
  // Money records must keep pointing at a child: such a profile can only be hidden.
  if (await dataSource.getRepository(Donation).existsBy({ studentId: student.id })) throw badRequest("This child has contributions. Unpublish the profile instead of deleting it.");
  if (await dataSource.getRepository(Sponsorship).existsBy({ studentId: student.id })) throw badRequest("This child has a sponsorship on record. Unpublish the profile instead of deleting it.");
  await students().delete(student.id);
  await removeImage(student.photoKey);
  await audit({ userId: user.id, action: "delete", entity: "student", entityId: student.id, summary: `Deleted student ${student.fullName}` });
  response.status(204).end();
});

adminSponsorshipRoutes.post("/students/:id/photo", write, imageUpload.single("file"), async (request, response) => {
  const student = await findStudent(studentId(request));
  const stored = await storeImage(checkImage(request.file).buffer, "students");
  // Point the profile at the new photo first: if anything fails, the old one is still there.
  await students().update(student.id, { photoUrl: stored.url, photoKey: stored.storageKey });
  await removeImage(student.photoKey).catch((error) => console.error("Could not delete the replaced photo", error));
  await audit({ userId: currentUser(request).id, action: "upload", entity: "student", entityId: student.id, summary: `Replaced the photo of ${student.fullName}` });
  response.json({ photoUrl: stored.url });
});

const updateSchema = z.object({ title: z.string().trim().min(2).max(160), body: z.string().trim().min(2).max(4000) });

adminSponsorshipRoutes.post("/students/:id/updates", write, async (request, response) => {
  const user = currentUser(request);
  const student = await findStudent(studentId(request));
  const update = await updates().save(updates().create({ ...parse(updateSchema, request.body), studentId: student.id, createdBy: user.id }));
  await notifySponsorsOfUpdate(student, update).catch((error) => console.error("Sponsor update notification failed", error));
  response.status(201).json(update);
});

adminSponsorshipRoutes.delete("/students/:id/updates/:updateId", write, async (request, response) => {
  await updates().delete({ id: param(request, "updateId"), studentId: studentId(request) });
  response.status(204).end();
});
