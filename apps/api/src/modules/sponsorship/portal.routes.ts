import { createHash, randomBytes } from "node:crypto";
import { isLocale } from "@cmp/shared/locales";
import { Router, type Request } from "express";
import { IsNull, MoreThan } from "typeorm";
import { z } from "zod";
import { requireInternalKey } from "../../auth/middleware";
import { config } from "../../config";
import { dataSource } from "../../data-source";
import { Donation, Donor, SponsorToken, Student, StudentUpdate } from "../../entities";
import { HttpError, parse } from "../../lib/http";
import { sendEmail } from "../email/mailer";
import { button, layout } from "../email/templates";
import { signReference } from "../donations/tokens";
import { studentsWithFunding } from "./students.service";

const tokens = () => dataSource.getRepository(SponsorToken);
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const LOGIN_MINUTES = 30;
const SESSION_DAYS = 30;

const loginCopy: Record<string, { subject: string; text: string; cta: string }> = {
  en: { subject: "Your sign-in link", text: "Use this link to see the children you support and your gifts. It works once, for 30 minutes.", cta: "Open my sponsor page" },
  fr: { subject: "Votre lien de connexion", text: "Utilisez ce lien pour voir les enfants que vous soutenez et vos dons. Il fonctionne une fois, pendant 30 minutes.", cta: "Ouvrir mon espace parrain" },
  sw: { subject: "Kiungo chako cha kuingia", text: "Tumia kiungo hiki kuona watoto unaowasaidia na michango yako. Kinafanya kazi mara moja, kwa dakika 30.", cta: "Fungua ukurasa wangu" },
  rw: { subject: "Umurongo wo kwinjira", text: "Koresha uyu murongo urebe abana ufasha n'inkunga watanze. Ukora rimwe, mu minota 30.", cta: "Fungura paji yanjye" },
};

async function issue(email: string, kind: SponsorToken["kind"], minutes: number): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await tokens().insert({ id: hash(token), email, kind, expiresAt: new Date(Date.now() + minutes * 60 * 1000) });
  return token;
}

/** The donor email behind a valid session bearer token, or a 401. */
async function sponsorEmail(request: Request): Promise<string> {
  const header = request.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const session = token ? await tokens().findOneBy({ id: hash(token), kind: "session", expiresAt: MoreThan(new Date()) }) : null;
  if (!session) throw new HttpError(401, "Please sign in again.");
  return session.email;
}

export const sponsorPortalRoutes = Router();

/**
 * Emails a one-time sign-in link if this address has given before. The answer is the same either way,
 * so nobody can find out who the Ministry's donors are.
 */
sponsorPortalRoutes.post("/sponsor/login", requireInternalKey, async (request, response) => {
  const { email, locale } = parse(z.object({ email: z.email().trim().toLowerCase(), locale: z.string().default("en") }), request.body);
  const lang = isLocale(locale) ? locale : "en";
  const known = await dataSource.getRepository(Donor).existsBy({ email });
  if (known) {
    const token = await issue(email, "login", LOGIN_MINUTES);
    const link = `${config.siteUrl}/${lang}/sponsor/my/verify?token=${token}`;
    const copy = loginCopy[lang];
    await sendEmail({ to: email, subject: copy.subject, html: layout(`<p>${copy.text}</p>${button(link, copy.cta)}`), text: `${copy.text}\n\n${link}` });
  }
  response.json({ ok: true });
});

/** Exchanges a sign-in link (once) for a 30-day session token. */
sponsorPortalRoutes.post("/sponsor/session", requireInternalKey, async (request, response) => {
  const { token } = parse(z.object({ token: z.string().min(20).max(100) }), request.body);
  const login = await tokens().findOneBy({ id: hash(token), kind: "login", usedAt: IsNull(), expiresAt: MoreThan(new Date()) });
  if (!login) throw new HttpError(400, "This sign-in link has expired or was already used.");
  await tokens().update(login.id, { usedAt: new Date() });
  const session = await issue(login.email, "session", SESSION_DAYS * 24 * 60);
  response.json({ token: session, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString() });
});

sponsorPortalRoutes.post("/sponsor/logout", async (request, response) => {
  const header = request.get("authorization") ?? "";
  if (header.startsWith("Bearer ")) await tokens().delete({ id: hash(header.slice(7)) });
  response.status(204).end();
});

/** The sponsor's own gifts (with receipt links) and the children they support. */
sponsorPortalRoutes.get("/sponsor/me", async (request, response) => {
  const email = await sponsorEmail(request);
  const donor = await dataSource.getRepository(Donor).findOneBy({ email });
  if (!donor) throw new HttpError(401, "Please sign in again.");
  const gifts = await dataSource.getRepository(Donation).find({ where: { donorId: donor.id, status: "succeeded" }, order: { createdAt: "DESC" } });
  const studentIds = [...new Set(gifts.map((gift) => gift.studentId).filter((id): id is string => Boolean(id)))];
  const students = studentIds.length ? await dataSource.getRepository(Student).createQueryBuilder("s").where("s.id IN (:...ids)", { ids: studentIds }).getMany() : [];
  const children = await Promise.all((await studentsWithFunding(students)).map(async (s) => ({
    code: s.published && s.consent ? s.code : null,
    fullName: s.fullName,
    photoUrl: s.consent ? s.photoUrl : null,
    school: s.school,
    className: s.className,
    goalMinor: s.goalMinor,
    funding: s.funding,
    updates: (await dataSource.getRepository(StudentUpdate).find({ where: { studentId: s.id }, order: { createdAt: "DESC" }, take: 3 })).map(({ id, title, body, createdAt }) => ({ id, title, body, createdAt })),
  })));
  response.json({
    name: donor.organization ?? donor.name,
    children,
    gifts: gifts.map((g) => ({ reference: g.reference, amountMinor: g.amountMinor, currency: g.currency, purpose: g.purpose, method: g.method, createdAt: g.createdAt, receiptNumber: g.receiptNumber, receiptToken: signReference(g.reference), forChild: students.find((s) => s.id === g.studentId)?.fullName ?? null })),
  });
});
