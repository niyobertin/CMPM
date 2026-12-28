import { createHash, randomBytes } from "node:crypto";
import { IsNull, MoreThan } from "typeorm";
import { dataSource } from "../data-source";
import { StaffPasswordReset, User } from "../entities";
import { badRequest } from "../lib/http";
import { sendStaffResetLink } from "../modules/email/staff-account";
import { audit } from "./audit";
import { hashPassword } from "./password";
import { deleteUserSessions } from "./sessions";

const LINK_MINUTES = 30;
/** Links one account may be sent within their lifetime, so nobody can flood an inbox. */
const MAX_LINKS = 3;

const resets = () => dataSource.getRepository(StaffPasswordReset);
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Emails a link only when an active account has this address. The caller learns nothing either way. */
export async function requestPasswordReset(email: string): Promise<void> {
  const user = await dataSource.getRepository(User).findOneBy({ email, active: true });
  if (!user) return;
  const since = new Date(Date.now() - LINK_MINUTES * 60_000);
  if ((await resets().countBy({ userId: user.id, createdAt: MoreThan(since) })) >= MAX_LINKS) return;
  const token = randomBytes(32).toString("base64url");
  await resets().insert({ id: hashToken(token), userId: user.id, expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000) });
  const result = await sendStaffResetLink(user, token, LINK_MINUTES);
  if (!result.ok) console.error("Password reset email failed", result.error);
}

/** Uses a link once: sets the password, signs the person out everywhere and retires their other links. */
export async function resetPassword(token: string, password: string): Promise<void> {
  const reset = await resets().findOne({ where: { id: hashToken(token), usedAt: IsNull(), expiresAt: MoreThan(new Date()), user: { active: true } }, relations: { user: true } });
  const used = reset ? await resets().update({ id: reset.id, usedAt: IsNull() }, { usedAt: new Date() }) : null;
  if (!reset || !used?.affected) throw badRequest("This link has expired or was already used. Ask for a new one.");
  await dataSource.getRepository(User).update(reset.userId, { passwordHash: await hashPassword(password), passwordTemporary: false });
  await resets().update({ userId: reset.userId, usedAt: IsNull() }, { usedAt: new Date() });
  await deleteUserSessions(reset.userId);
  await audit({ userId: reset.userId, action: "update", entity: "user", entityId: reset.userId, summary: `${reset.user.name} reset their password` });
}
