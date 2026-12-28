import { createHash, randomBytes } from "node:crypto";
import { MoreThan } from "typeorm";
import { dataSource } from "../data-source";
import { Session, User } from "../entities";
import { idleSince, needsTouch } from "./idle";

const SESSION_DAYS = 7;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const sessions = () => dataSource.getRepository(Session);

export type StaffUser = Pick<User, "id" | "name" | "email" | "role" | "phone" | "jobTitle" | "passwordTemporary">;

/** Starts a session and returns the bearer token (only its hash is stored). */
export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await sessions().insert({ id: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function deleteSession(token: string): Promise<void> {
  await sessions().delete({ id: hashToken(token) });
}

export async function deleteUserSessions(userId: string): Promise<void> {
  await sessions().delete({ userId });
}

/** The active staff member who owns `token`, or null. */
export async function userForToken(token: string): Promise<StaffUser | null> {
  const session = await sessions().findOne({
    where: { id: hashToken(token), expiresAt: MoreThan(new Date()), lastSeenAt: MoreThan(idleSince()), user: { active: true } },
    relations: { user: true },
  });
  if (!session) return null;
  if (needsTouch(session.lastSeenAt)) await sessions().update({ id: session.id }, { lastSeenAt: new Date() });
  const { id, name, email, role, phone, jobTitle, passwordTemporary } = session.user;
  return { id, name, email, role, phone, jobTitle, passwordTemporary };
}
