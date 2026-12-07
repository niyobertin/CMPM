"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { audit } from "@/auth/audit";
import { requirePermission } from "@/auth/guard";
import { hashPassword, MIN_PASSWORD_LENGTH } from "@/auth/password";
import { destroyUserSessions } from "@/auth/session";
import { findUserByEmail, findUserById, hasOtherActiveAdmin, insertUser, updateUser } from "@/auth/users-store";
import { isUuid } from "@/cms/admin-store";
import { roles, type Role } from "@/db/schema";
import { failure, success, type ActionState } from "../../action-state";

const newUserSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  email: z.email("Enter a valid email.").trim().toLowerCase(),
  role: z.enum(roles),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`).max(200),
});

export async function createUserAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requirePermission("users:manage");
  const parsed = newUserSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  if (await findUserByEmail(parsed.data.email)) return failure("A staff account with this email already exists.");

  const { password, ...rest } = parsed.data;
  const user = await insertUser({ ...rest, passwordHash: await hashPassword(password) });
  await audit({ userId: admin.id, action: "create", entity: "user", entityId: user.id, summary: `Created ${user.role} account for ${user.email}` });
  revalidatePath("/admin/users");
  return success(`Account created. Share the password with ${user.name} securely; they can change it under “My account”.`);
}

export async function changeRoleAction(id: string, form: FormData): Promise<void> {
  const admin = await requirePermission("users:manage");
  const role = String(form.get("role")) as Role;
  if (!isUuid(id) || !roles.includes(role)) return;
  if (role !== "admin" && !(await hasOtherActiveAdmin(id))) return;
  await updateUser(id, { role });
  await audit({ userId: admin.id, action: "update", entity: "user", entityId: id, summary: `Changed a staff role to ${role}` });
  revalidatePath("/admin/users");
}

export async function setUserActiveAction(id: string, active: boolean): Promise<void> {
  const admin = await requirePermission("users:manage");
  if (!isUuid(id) || id === admin.id) return;
  const user = await findUserById(id);
  if (!user || (!active && user.role === "admin" && !(await hasOtherActiveAdmin(id)))) return;

  await updateUser(id, { active });
  if (!active) await destroyUserSessions(id);
  await audit({ userId: admin.id, action: "update", entity: "user", entityId: id, summary: `${active ? "Reactivated" : "Deactivated"} ${user.email}` });
  revalidatePath("/admin/users");
}
