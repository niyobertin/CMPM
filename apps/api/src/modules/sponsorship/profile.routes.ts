import { isLocale } from "@cmp/shared/locales";
import { Router, type Request } from "express";
import { Not } from "typeorm";
import { z } from "zod";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "../../auth/password";
import { HttpError, parse } from "../../lib/http";
import { rateLimit } from "../../lib/rate-limit";
import { sponsorEmail } from "./portal.routes";
import { accounts, ensureVerifiedAccount, hashToken, tokens } from "./sponsor-auth.service";

/** Letters, marks, spaces and normal punctuation only: no invisible control or formatting characters. */
const NAME_PATTERN = /^[^\p{C}]+$/u;

/** Only these fields can change; anything else sent (an email, a role) is dropped by zod. */
const profileSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120).regex(NAME_PATTERN, "Please remove special characters from your name."),
  locale: z.string().refine(isLocale, "Choose a language."),
});

const passwordSchema = z.object({
  current: z.string().max(200).optional().default(""),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`).max(200),
});

const bearer = (request: Request) => (request.get("authorization") ?? "").replace(/^Bearer /, "");

/** The signed-in sponsor's own account settings: name, email language and password. */
export const sponsorProfileRoutes = Router();
const passwordLimit = rateLimit({ name: "sponsor-password", max: 5, windowMinutes: 15 });
const profileLimit = rateLimit({ name: "sponsor-profile", max: 20, windowMinutes: 15 });

sponsorProfileRoutes.patch("/sponsor/profile", profileLimit, async (request, response) => {
  const email = await sponsorEmail(request);
  const input = parse(profileSchema, request.body);
  const account = await ensureVerifiedAccount(email);
  await accounts().update(account.id, input);
  response.json({ ok: true });
});

/**
 * Sets or changes the password. An account that already has one must give it first (Google and
 * email-link accounts may add one). Every other session is signed out; this one stays.
 */
sponsorProfileRoutes.post("/sponsor/password", passwordLimit, async (request, response) => {
  const email = await sponsorEmail(request);
  const input = parse(passwordSchema, request.body);
  const account = await ensureVerifiedAccount(email);
  const { passwordHash } = (await accounts().createQueryBuilder("a").addSelect("a.passwordHash").where("a.id = :id", { id: account.id }).getOne()) ?? {};
  if (passwordHash && !(await verifyPassword(input.current, passwordHash))) throw new HttpError(400, "Your current password is incorrect.");
  await accounts().update(account.id, { passwordHash: await hashPassword(input.password) });
  await tokens().delete({ email, kind: "session", id: Not(hashToken(bearer(request))) });
  response.json({ ok: true });
});
