import { Router } from "express";
import { MoreThan } from "typeorm";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requireAuth } from "../../auth/middleware";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "../../auth/password";
import { resendCode, startChallenge, verifyCode } from "../../auth/otp";
import { createSession, deleteSession, deleteUserSessions } from "../../auth/sessions";
import { dataSource } from "../../data-source";
import { AuditLog, User } from "../../entities";
import { HttpError, badRequest, parse } from "../../lib/http";
import { rateLimit } from "../../lib/rate-limit";

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
const WRONG = "Email or password is incorrect.";

const users = () => dataSource.getRepository(User);
const loginSchema = z.object({ email: z.string().trim().toLowerCase(), password: z.string().min(1) });

/** Blocks an email after repeated failures, using the audit log as the counter. */
async function isLockedOut(email: string): Promise<boolean> {
  const since = new Date(Date.now() - LOCK_MINUTES * 60 * 1000);
  const failures = await dataSource.getRepository(AuditLog).count({ where: { action: "login_failed", entityId: email, createdAt: MoreThan(since) } });
  return failures >= MAX_FAILURES;
}

async function checkCredentials(email: string, password: string): Promise<User | null> {
  const user = await users().findOne({ where: { email }, select: { id: true, name: true, email: true, role: true, active: true, passwordHash: true } });
  return user?.active && (await verifyPassword(password, user.passwordHash)) ? user : null;
}

export const authRoutes = Router();

authRoutes.post("/login", async (request, response) => {
  const { email, password } = parse(loginSchema, request.body);
  if (await isLockedOut(email)) throw new HttpError(429, `Too many attempts. Try again in ${LOCK_MINUTES} minutes.`);

  const user = await checkCredentials(email, password);
  if (!user) {
    await audit({ userId: null, action: "login_failed", entity: "auth", entityId: email, summary: `Failed sign-in for ${email}` });
    throw new HttpError(401, WRONG);
  }
  // No session yet: the password only earns an emailed code.
  response.json({ otpRequired: true, ...(await startChallenge(user)) });
});

const challenge = z.string().min(20).max(200);
const codeLimit = rateLimit({ name: "staff-otp", max: 20, windowMinutes: 10 });

authRoutes.post("/verify-otp", codeLimit, async (request, response) => {
  const input = parse(z.object({ challenge, code: z.string().trim().regex(/^\d{6}$/, "Enter the six digits.") }), request.body);
  const user = await verifyCode(input.challenge, input.code);
  const session = await createSession(user.id);
  await users().update(user.id, { lastLoginAt: new Date() });
  await audit({ userId: user.id, action: "login", entity: "auth", summary: `${user.name} signed in` });
  response.json({ ...session, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

authRoutes.post("/resend-otp", codeLimit, async (request, response) => {
  response.json(await resendCode(parse(z.object({ challenge }), request.body).challenge));
});

authRoutes.post("/logout", requireAuth, async (request, response) => {
  const user = currentUser(request);
  await deleteSession(request.token!);
  await audit({ userId: user.id, action: "logout", entity: "auth", summary: `${user.name} signed out` });
  response.status(204).end();
});

authRoutes.get("/me", requireAuth, (request, response) => {
  response.json(currentUser(request));
});

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.email("Enter a valid email.").trim().toLowerCase(),
  phone: z.string().trim().max(40).optional().transform((v) => v || null),
  jobTitle: z.string().trim().max(120).optional().transform((v) => v || null),
  /** Needed only when the email changes: it is how you sign in. */
  current: z.string().optional(),
});

/** Staff update their own name, email, phone and job title. Role and status stay with administrators. */
authRoutes.patch("/me", requireAuth, async (request, response) => {
  const user = currentUser(request);
  const { current, ...profile } = parse(profileSchema, request.body);
  if (profile.email !== user.email) {
    if (!current || !(await checkCredentials(user.email, current))) throw badRequest("Enter your current password to change your email.");
    if (await users().existsBy({ email: profile.email })) throw badRequest("A staff account with this email already exists.");
  }
  await users().update(user.id, profile);
  await audit({ userId: user.id, action: "update", entity: "user", entityId: user.id, summary: `${user.name} updated their profile` });
  response.json({ ...user, ...profile });
});

const passwordSchema = z.object({ current: z.string(), next: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`).max(200) });

/** Changes the password and signs out every other device. Returns a fresh token. */
authRoutes.post("/password", requireAuth, async (request, response) => {
  const user = currentUser(request);
  const { current, next } = parse(passwordSchema, request.body);
  if (!(await checkCredentials(user.email, current))) throw badRequest("Your current password is incorrect.");

  await users().update(user.id, { passwordHash: await hashPassword(next) });
  await deleteUserSessions(user.id);
  await audit({ userId: user.id, action: "update", entity: "user", entityId: user.id, summary: `${user.name} changed their password` });
  response.json(await createSession(user.id));
});
