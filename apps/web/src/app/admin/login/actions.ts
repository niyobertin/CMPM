"use server";

import { and, count, eq, gt, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { audit } from "@/auth/audit";
import { verifyPassword } from "@/auth/password";
import { createSession, destroySession, getSessionUser } from "@/auth/session";
import { getDb } from "@/db/client";
import { auditLogs, users } from "@/db/schema";
import { failure, type ActionState } from "../action-state";

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
const GENERIC_ERROR = "Email or password is incorrect.";

export async function signIn(_state: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return failure(GENERIC_ERROR);
  if (await isLockedOut(email)) return failure(`Too many attempts. Try again in ${LOCK_MINUTES} minutes.`);

  const [user] = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
  const valid = user?.active ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !valid) {
    await audit({ userId: user?.id ?? null, action: "login_failed", entity: "auth", entityId: email, summary: `Failed sign-in for ${email}` });
    return failure(GENERIC_ERROR);
  }

  await createSession(user.id);
  await getDb().update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await audit({ userId: user.id, action: "login", entity: "auth", summary: `${user.name} signed in` });
  redirect("/admin");
}

/** Blocks an email after repeated failures, using the audit log as the counter. */
async function isLockedOut(email: string): Promise<boolean> {
  const since = sql`now() - make_interval(mins => ${LOCK_MINUTES})`;
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(auditLogs)
    .where(and(eq(auditLogs.action, "login_failed"), eq(auditLogs.entityId, email), gt(auditLogs.createdAt, since)));
  return total >= MAX_FAILURES;
}

export async function signOut(): Promise<void> {
  const user = await getSessionUser();
  await destroySession();
  if (user) await audit({ userId: user.id, action: "logout", entity: "auth", summary: `${user.name} signed out` });
  redirect("/admin/login");
}
