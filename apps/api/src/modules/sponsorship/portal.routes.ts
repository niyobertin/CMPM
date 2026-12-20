import type { DonationStatus } from "@cmp/shared/enums";
import { isLocale } from "@cmp/shared/locales";
import { Router, type Request } from "express";
import { In, MoreThan } from "typeorm";
import { z } from "zod";
import { dataSource } from "../../data-source";
import { ChildMessage, Donation, Donor, Sponsorship, Student, StudentUpdate } from "../../entities";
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
  const account = await accounts().findOneBy({ email: session.email });
  if (account && (!account.active || account.archivedAt)) throw new HttpError(403, "This sponsor account is deactivated. Please contact the ministry.");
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

/** Gift statuses a sponsor sees in their payment history (cancelled and reversed stay staff-only). */
const visibleStatuses: DonationStatus[] = ["succeeded", "pending", "failed"];

/** Totals per currency, so RWF and USD gifts are never added together. */
function totalsByCurrency(gifts: Donation[]): { currency: string; amountMinor: number }[] {
  const totals = new Map<string, number>();
  for (const gift of gifts) totals.set(gift.currency, (totals.get(gift.currency) ?? 0) + gift.amountMinor);
  return [...totals].map(([currency, amountMinor]) => ({ currency, amountMinor }));
}

/** What one sponsor gave to one child, and since when. */
function givenToChild(gifts: Donation[], studentId: string) {
  const own = gifts.filter((gift) => gift.studentId === studentId);
  const since = own.reduce<Date | null>((first, gift) => (!first || gift.createdAt < first ? gift.createdAt : first), null);
  return { given: totalsByCurrency(own), since };
}

async function childForSponsor(student: Awaited<ReturnType<typeof studentsWithFunding>>[number], gifts: Donation[], letters: ChildMessage[]) {
  const updates = await dataSource.getRepository(StudentUpdate).find({ where: { studentId: student.id }, order: { createdAt: "DESC" }, take: 3 });
  return {
    id: student.id,
    code: student.published && student.consent ? student.code : null,
    fullName: student.fullName,
    photoUrl: student.consent ? student.photoUrl : null,
    school: student.school,
    className: student.className,
    goalMinor: student.goalMinor,
    funding: student.funding,
    ...givenToChild(gifts, student.id),
    letters: letters.filter((l) => l.studentId === student.id).slice(0, 5).map(({ id, subject, status, createdAt, deliveredAt }) => ({ id, subject, status: status === "delivered" ? "delivered" : "sent", createdAt, deliveredAt })),
    updates: updates.map(({ id, title, body, createdAt }) => ({ id, title, body, createdAt })),
  };
}

function giftForSponsor(gift: Donation, students: Student[]) {
  const succeeded = gift.status === "succeeded";
  return {
    reference: gift.reference,
    amountMinor: gift.amountMinor,
    currency: gift.currency,
    purpose: gift.purpose,
    method: gift.method,
    frequency: gift.frequency,
    status: gift.status,
    createdAt: gift.createdAt,
    receiptNumber: succeeded ? gift.receiptNumber : null,
    receiptToken: succeeded ? signReference(gift.reference) : null,
    forChild: students.find((s) => s.id === gift.studentId)?.fullName ?? null,
  };
}

/** Profile facts: language, how they sign in, and since when. */
async function accountSummary(email: string, lettersSent: number) {
  const account = await accounts().createQueryBuilder("a").addSelect("a.passwordHash").where("a.email = :email", { email }).getOne();
  return {
    locale: account?.locale ?? "en",
    hasPassword: Boolean(account?.passwordHash),
    google: Boolean(account?.googleId),
    memberSince: account?.createdAt ?? null,
    lastLoginAt: account?.lastLoginAt ?? null,
    lettersSent,
  };
}

/** The sponsor's own gifts (all visible statuses, receipts for confirmed ones) and the children they support. */
sponsorPortalRoutes.get("/sponsor/me", async (request, response) => {
  const email = await sponsorEmail(request);
  const [account, donor] = await Promise.all([accounts().findOneBy({ email }), dataSource.getRepository(Donor).findOneBy({ email })]);
  if (!account && !donor) throw new HttpError(401, "Please sign in again.");
  const all = donor ? await dataSource.getRepository(Donation).find({ where: { donorId: donor.id, status: In(visibleStatuses) }, order: { createdAt: "DESC" } }) : [];
  const confirmed = all.filter((gift) => gift.status === "succeeded");
  // Children are those with a confirmed gift or a live sponsorship agreement created by staff.
  const liveSponsorships = donor
    ? await dataSource.getRepository(Sponsorship).find({ where: { donorId: donor.id, status: In(["active", "paused"]) } })
    : [];
  const studentIds = [...new Set([
    ...confirmed.map((gift) => gift.studentId).filter((id): id is string => Boolean(id)),
    ...liveSponsorships.map((sponsorship) => sponsorship.studentId),
  ])];
  const students = studentIds.length ? await dataSource.getRepository(Student).findBy({ id: In(studentIds) }) : [];
  const letters = donor && studentIds.length ? await dataSource.getRepository(ChildMessage).find({ where: { donorId: donor.id }, order: { createdAt: "DESC" } }) : [];
  const children = await Promise.all((await studentsWithFunding(students)).map((s) => childForSponsor(s, confirmed, letters)));
  response.json({
    name: account?.name ?? donor?.organization ?? donor?.name ?? email,
    email,
    account: await accountSummary(email, letters.length),
    totals: totalsByCurrency(confirmed),
    children,
    gifts: all.map((gift) => giftForSponsor(gift, students)),
  });
});

/** A letter from the signed-in sponsor to a child they support. Staff are notified in the dashboard and by email. */
sponsorPortalRoutes.post("/sponsor/letters", async (request, response) => {
  const donor = await sponsorDonor(request);
  const letter = await sendLetter(donor, parse(letterSchema, request.body));
  response.status(201).json({ id: letter.id });
});
