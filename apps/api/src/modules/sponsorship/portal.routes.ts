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
import { ageOf } from "./sponsorship.routes";
import { studentsWithFunding } from "./students.service";
import { idleSince, needsTouch } from "../../auth/idle";

/** The email behind a valid sponsor session bearer token, or a 401. */
export async function sponsorEmail(request: Request): Promise<string> {
  const header = request.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = token ? await tokens().findOneBy({ id: hashToken(token), kind: "session", expiresAt: MoreThan(new Date()), lastSeenAt: MoreThan(idleSince()) }) : null;
  if (!session) throw new HttpError(401, "Please sign in again.");
  if (needsTouch(session.lastSeenAt)) await tokens().update({ id: session.id }, { lastSeenAt: new Date() });
  const account = await accounts().findOneBy({ email: session.email });
  if (account && (!account.active || account.archivedAt)) throw new HttpError(403, "This sponsor account is deactivated. Please contact the ministry.");
  return session.email;
}

/** Every donor profile with this email, whatever its capitals. The first is the one new records use. */
const donorsFor = (email: string) => dataSource.getRepository(Donor).createQueryBuilder("d").where("lower(d.email) = lower(:email)", { email }).orderBy("d.sponsor_account_id", "ASC", "NULLS LAST").addOrderBy("d.created_at", "ASC").getMany();

async function sponsorDonor(request: Request): Promise<Donor> {
  const [donor] = await donorsFor(await sponsorEmail(request));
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

/** A failed gift that staff turned down is shown as rejected, with their reason. */
const sponsorStatus = (gift: Donation) => (gift.status === "failed" && gift.rejectionReason ? "rejected" : gift.status);

/** Totals per currency, so RWF and USD gifts are never added together. */
function totalsByCurrency(gifts: Donation[]): { currency: string; amountMinor: number }[] {
  const totals = new Map<string, number>();
  for (const gift of gifts) totals.set(gift.currency, (totals.get(gift.currency) ?? 0) + gift.amountMinor);
  return [...totals].map(([currency, amountMinor]) => ({ currency, amountMinor }));
}

/** What one sponsor gave to one child (confirmed gifts only), and since when. */
function givenToChild(gifts: Donation[], studentId: string) {
  const own = gifts.filter((gift) => gift.studentId === studentId && gift.status === "succeeded");
  const since = own.reduce<Date | null>((first, gift) => (!first || gift.createdAt < first ? gift.createdAt : first), null);
  return { given: totalsByCurrency(own), since };
}

/** The sponsor's agreement for a child (newest first in `agreements`) and the state of their latest payment. */
function agreementAndPayment(studentId: string, gifts: Donation[], agreements: Sponsorship[]) {
  const agreement = agreements.find((s) => s.studentId === studentId && ["active", "paused"].includes(s.status)) ?? agreements.find((s) => s.studentId === studentId);
  const latest = gifts.find((gift) => gift.studentId === studentId);
  return {
    sponsorship: agreement ? { amountMinor: agreement.amountMinor, currency: agreement.currency, frequency: agreement.frequency, status: agreement.status, startedAt: agreement.startedAt } : null,
    paymentStatus: latest ? sponsorStatus(latest) : null,
  };
}

async function childForSponsor(student: Awaited<ReturnType<typeof studentsWithFunding>>[number], gifts: Donation[], agreements: Sponsorship[], letters: ChildMessage[]) {
  const updates = await dataSource.getRepository(StudentUpdate).find({ where: { studentId: student.id }, order: { createdAt: "DESC" }, take: 3 });
  return {
    id: student.id,
    code: student.published && student.consent ? student.code : null,
    fullName: student.fullName,
    age: ageOf(student),
    photoUrl: student.consent ? student.photoUrl : null,
    school: student.school,
    className: student.className,
    goalMinor: student.goalMinor,
    funding: student.funding,
    ...givenToChild(gifts, student.id),
    ...agreementAndPayment(student.id, gifts, agreements),
    letters: letters.filter((l) => l.studentId === student.id).slice(0, 5).map(({ id, subject, status, createdAt, deliveredAt }) => ({ id, subject, status: status === "delivered" ? "delivered" : "sent", createdAt, deliveredAt })),
    updates: updates.map(({ id, title, body, createdAt }) => ({ id, title, body, createdAt })),
  };
}

function giftForSponsor(gift: Donation, students: Student[]) {
  const succeeded = gift.status === "succeeded";
  const child = students.find((s) => s.id === gift.studentId);
  return {
    reference: gift.reference,
    amountMinor: gift.amountMinor,
    currency: gift.currency,
    purpose: gift.purpose,
    method: gift.method,
    frequency: gift.frequency,
    status: sponsorStatus(gift),
    rejectionReason: gift.status === "failed" ? gift.rejectionReason : null,
    reviewedAt: gift.reviewedAt,
    createdAt: gift.createdAt,
    receiptNumber: succeeded ? gift.receiptNumber : null,
    receiptToken: succeeded ? signReference(gift.reference) : null,
    forChild: child?.fullName ?? null,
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

/** The sponsor's own gifts (with receipts for confirmed ones), agreements and the children they support. */
sponsorPortalRoutes.get("/sponsor/me", async (request, response) => {
  const email = await sponsorEmail(request);
  const [account, donors] = await Promise.all([accounts().findOneBy({ email }), donorsFor(email)]);
  const [donor] = donors;
  if (!account && !donor) throw new HttpError(401, "Please sign in again.");
  const donorId = In(donors.map((d) => d.id));
  const all = donor ? await dataSource.getRepository(Donation).find({ where: { donorId, status: In(visibleStatuses) }, order: { createdAt: "DESC" } }) : [];
  const confirmed = all.filter((gift) => gift.status === "succeeded");
  const agreements = donor ? await dataSource.getRepository(Sponsorship).find({ where: { donorId }, order: { createdAt: "DESC" } }) : [];
  // Children are those with a confirmed gift or a live agreement; an unpaid attempt alone earns no profile.
  const supported = new Set([
    ...confirmed.map((gift) => gift.studentId).filter((id): id is string => Boolean(id)),
    ...agreements.filter((s) => ["active", "paused"].includes(s.status)).map((s) => s.studentId),
  ]);
  const studentIds = [...new Set([...supported, ...all.map((gift) => gift.studentId).filter((id): id is string => Boolean(id))])];
  const students = studentIds.length ? await dataSource.getRepository(Student).findBy({ id: In(studentIds) }) : [];
  const letters = donor && supported.size ? await dataSource.getRepository(ChildMessage).find({ where: { donorId }, order: { createdAt: "DESC" } }) : [];
  const funded = await studentsWithFunding(students.filter((s) => supported.has(s.id)));
  const children = await Promise.all(funded.map((s) => childForSponsor(s, all, agreements, letters)));
  const gifts = all.map((gift) => giftForSponsor(gift, students));
  response.locals.lists = { payments: gifts, receipts: gifts.filter((gift) => gift.status === "succeeded") };
  response.json({
    name: account?.name ?? donor?.organization ?? donor?.name ?? email,
    email,
    account: await accountSummary(email, letters.length),
    totals: totalsByCurrency(confirmed),
    activeSponsorships: agreements.filter((s) => s.status === "active").length,
    children,
    gifts,
  });
});

/** A letter from the signed-in sponsor to a child they support. Staff are notified in the dashboard and by email. */
sponsorPortalRoutes.post("/sponsor/letters", async (request, response) => {
  const donor = await sponsorDonor(request);
  const letter = await sendLetter(donor, parse(letterSchema, request.body));
  response.status(201).json({ id: letter.id });
});
