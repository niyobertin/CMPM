import { isLocale } from "@cmp/shared/locales";
import { Router, type Request } from "express";
import { MoreThan } from "typeorm";
import { z } from "zod";
import { dataSource } from "../../data-source";
import { ChildMessage, Donation, Donor, Student, StudentUpdate } from "../../entities";
import { HttpError, parse } from "../../lib/http";
import { signReference } from "../donations/tokens";
import { sendLetter } from "../letters/letters.service";
import { accounts, hashToken, tokens } from "./sponsor-auth.service";
import { studentsWithFunding } from "./students.service";

/** The email behind a valid sponsor session bearer token, or a 401. */
export async function sponsorEmail(request: Request): Promise<string> {
  const header = request.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = token ? await tokens().findOneBy({ id: hashToken(token), kind: "session", expiresAt: MoreThan(new Date()) }) : null;
  if (!session) throw new HttpError(401, "Please sign in again.");
  return session.email;
}

async function sponsorDonor(request: Request): Promise<Donor> {
  const donor = await dataSource.getRepository(Donor).findOneBy({ email: await sponsorEmail(request) });
  if (!donor) throw new HttpError(403, "You can only write to children you support.");
  return donor;
}

const letterSchema = z.object({
  studentId: z.uuid(),
  subject: z.string().trim().min(2, "Please add a subject.").max(120),
  body: z.string().trim().min(10, "Please write at least a few words.").max(4000, "Please keep the letter under 4,000 characters."),
  locale: z.string().transform((value) => (isLocale(value) ? value : "en")),
});

/** The signed-in sponsor's portal (sign-in and accounts live in sponsor-auth.routes.ts). */
export const sponsorPortalRoutes = Router();

/** The sponsor's own gifts (with receipt links) and the children they support. */
sponsorPortalRoutes.get("/sponsor/me", async (request, response) => {
  const email = await sponsorEmail(request);
  const [account, donor] = await Promise.all([accounts().findOneBy({ email }), dataSource.getRepository(Donor).findOneBy({ email })]);
  if (!account && !donor) throw new HttpError(401, "Please sign in again.");
  const gifts = donor ? await dataSource.getRepository(Donation).find({ where: { donorId: donor.id, status: "succeeded" }, order: { createdAt: "DESC" } }) : [];
  const studentIds = [...new Set(gifts.map((gift) => gift.studentId).filter((id): id is string => Boolean(id)))];
  const students = studentIds.length ? await dataSource.getRepository(Student).createQueryBuilder("s").where("s.id IN (:...ids)", { ids: studentIds }).getMany() : [];
  const letters = donor && studentIds.length ? await dataSource.getRepository(ChildMessage).find({ where: { donorId: donor!.id }, order: { createdAt: "DESC" } }) : [];
  const children = await Promise.all((await studentsWithFunding(students)).map(async (s) => ({
    id: s.id,
    code: s.published && s.consent ? s.code : null,
    fullName: s.fullName,
    photoUrl: s.consent ? s.photoUrl : null,
    school: s.school,
    className: s.className,
    goalMinor: s.goalMinor,
    funding: s.funding,
    letters: letters.filter((l) => l.studentId === s.id).slice(0, 5).map(({ id, subject, status, createdAt, deliveredAt }) => ({ id, subject, status: status === "delivered" ? "delivered" : "sent", createdAt, deliveredAt })),
    updates: (await dataSource.getRepository(StudentUpdate).find({ where: { studentId: s.id }, order: { createdAt: "DESC" }, take: 3 })).map(({ id, title, body, createdAt }) => ({ id, title, body, createdAt })),
  })));
  response.json({
    name: account?.name ?? donor?.organization ?? donor?.name ?? email,
    email,
    children,
    gifts: gifts.map((g) => ({ reference: g.reference, amountMinor: g.amountMinor, currency: g.currency, purpose: g.purpose, method: g.method, createdAt: g.createdAt, receiptNumber: g.receiptNumber, receiptToken: signReference(g.reference), forChild: students.find((s) => s.id === g.studentId)?.fullName ?? null })),
  });
});

/** A letter from the signed-in sponsor to a child they support. Staff are notified in the dashboard and by email. */
sponsorPortalRoutes.post("/sponsor/letters", async (request, response) => {
  const donor = await sponsorDonor(request);
  const letter = await sendLetter(donor, parse(letterSchema, request.body));
  response.status(201).json({ id: letter.id });
});
