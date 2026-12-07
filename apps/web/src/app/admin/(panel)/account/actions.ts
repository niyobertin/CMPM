"use server";

import { audit } from "@/auth/audit";
import { requireUser } from "@/auth/guard";
import { hashPassword, MIN_PASSWORD_LENGTH, verifyPassword } from "@/auth/password";
import { createSession, destroyUserSessions } from "@/auth/session";
import { findUserById, updateUser } from "@/auth/users-store";
import { failure, success, type ActionState } from "../../action-state";

export async function changePasswordAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");
  if (next.length < MIN_PASSWORD_LENGTH) return failure(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
  if (next !== form.get("confirm")) return failure("The new passwords don't match.");

  const account = await findUserById(user.id);
  if (!account || !(await verifyPassword(current, account.passwordHash))) return failure("Your current password is incorrect.");

  await updateUser(user.id, { passwordHash: await hashPassword(next) });
  await destroyUserSessions(user.id); // signs out other devices
  await createSession(user.id);
  await audit({ userId: user.id, action: "update", entity: "user", entityId: user.id, summary: `${user.name} changed their password` });
  return success("Password changed. Other devices have been signed out.");
}
