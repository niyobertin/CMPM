import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { IsNull, MoreThan } from "typeorm";
import { dataSource } from "../data-source";
import { StaffOtp, User } from "../entities";
import { HttpError } from "../lib/http";
import { sendEmail } from "../modules/email/mailer";
import { escape, layout } from "../modules/email/templates";

/** Second step of staff sign-in: a six-digit code by email. Only a keyed hash of the code is stored. */
const setting = (name: string, fallback: number) => Number(process.env[name]) || fallback;
export const otpMinutes = () => setting("OTP_TTL_MINUTES", 10);
export const otpResendSeconds = () => setting("OTP_RESEND_SECONDS", 60);
export const otpMaxAttempts = () => setting("OTP_MAX_ATTEMPTS", 5);
/** Codes one account may be sent within the code lifetime, so a known password can't flood an inbox. */
const MAX_CODES = 5;

const otps = () => dataSource.getRepository(StaffOtp);
const hashChallenge = (challenge: string) => createHash("sha256").update(challenge).digest("hex");
const secret = () => {
  const value = process.env.OTP_SECRET || process.env.DONATION_SECRET;
  if (!value) throw new Error("Set OTP_SECRET (or DONATION_SECRET) to sign staff sign-in codes.");
  return value;
};
const hashCode = (id: string, code: string) => createHmac("sha256", secret()).update(`${id}:${code}`).digest("hex");

export type Challenge = { challenge: string; expiresAt: Date; resendSeconds: number };

async function deliver(user: Pick<User, "email" | "name">, code: string): Promise<void> {
  const intro = `Your sign-in code is below. It works once, for ${otpMinutes()} minutes. If you didn't try to sign in, change your password.`;
  const result = await sendEmail({
    to: user.email,
    subject: "Your CMP staff sign-in code",
    html: layout(`<p>Hello ${escape(user.name)},</p><p>${escape(intro)}</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px">${code}</p>`),
    text: `Hello ${user.name},\n\n${intro}\n\nCode: ${code}`,
  });
  if (result.ok) return;
  console.error("Sign-in code email failed", result.error);
  throw new HttpError(503, "We couldn't email your sign-in code. Try again, or ask your administrator to check the email settings.");
}

const newCode = () => String(randomInt(1_000_000)).padStart(6, "0");

/** Starts a challenge: earlier unused codes of this user stop working. */
export async function startChallenge(user: Pick<User, "id" | "email" | "name">): Promise<Challenge> {
  const since = new Date(Date.now() - otpMinutes() * 60_000);
  if ((await otps().countBy({ userId: user.id, usedAt: IsNull(), createdAt: MoreThan(since) })) >= MAX_CODES) throw new HttpError(429, "Too many codes requested. Wait a few minutes and try again.");
  const challenge = randomBytes(32).toString("base64url");
  const id = hashChallenge(challenge);
  const code = newCode();
  const expiresAt = new Date(Date.now() + otpMinutes() * 60_000);
  await otps().update({ userId: user.id, usedAt: IsNull() }, { expiresAt: new Date() });
  await otps().insert({ id, userId: user.id, codeHash: hashCode(id, code), expiresAt, sentAt: new Date() });
  await deliver(user, code);
  return { challenge, expiresAt, resendSeconds: otpResendSeconds() };
}

const live = (id: string) => otps().findOne({ where: { id, usedAt: IsNull(), expiresAt: MoreThan(new Date()), user: { active: true } }, relations: { user: true } });

const EXPIRED = "This code has expired. Sign in again to get a new one.";

/** A fresh code for the same challenge, after the cooldown. Attempts are not reset. */
export async function resendCode(challenge: string): Promise<{ resendSeconds: number }> {
  const otp = await live(hashChallenge(challenge));
  if (!otp) throw new HttpError(401, EXPIRED);
  const wait = otpResendSeconds() * 1000 - (Date.now() - otp.sentAt.getTime());
  if (wait > 0) throw new HttpError(429, `Please wait ${Math.ceil(wait / 1000)} seconds before asking again.`);
  const code = newCode();
  await otps().update(otp.id, { codeHash: hashCode(otp.id, code), sentAt: new Date() });
  await deliver(otp.user, code);
  return { resendSeconds: otpResendSeconds() };
}

/** Returns the user once, for the right code within the attempt limit. */
export async function verifyCode(challenge: string, code: string): Promise<User> {
  const id = hashChallenge(challenge);
  // Count the attempt first, in one statement, so parallel guesses can't exceed the limit.
  const counted = await otps().createQueryBuilder().update().set({ attempts: () => "attempts + 1" })
    .where("id = :id AND used_at IS NULL AND expires_at > now() AND attempts < :max", { id, max: otpMaxAttempts() }).execute();
  const otp = counted.affected ? await live(id) : null;
  if (!otp) throw new HttpError(401, EXPIRED);
  if (!timingSafeEqual(Buffer.from(hashCode(id, code)), Buffer.from(otp.codeHash))) throw new HttpError(400, "That code isn't right.");
  const used = await otps().update({ id, usedAt: IsNull() }, { usedAt: new Date() });
  if (!used.affected) throw new HttpError(401, EXPIRED);
  return otp.user;
}
