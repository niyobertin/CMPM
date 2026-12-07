"use server";

import { roles, type Role } from "@cmp/shared/enums";
import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi, ignoreApiRefusal } from "../../from-api";

export async function createUserAction(_state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    const user = await adminApi<{ name: string }>("/users", { method: "POST", body: Object.fromEntries(form) });
    revalidatePath("/admin/users");
    return success(`Account created. Share the password with ${user.name} securely; they can change it under “My account”.`);
  });
}

export async function changeRoleAction(id: string, form: FormData): Promise<void> {
  const role = String(form.get("role")) as Role;
  if (!roles.includes(role)) return;
  await adminApi(`/users/${id}`, { method: "PATCH", body: { role } }).catch(ignoreApiRefusal);
  revalidatePath("/admin/users");
}

export async function setUserActiveAction(id: string, active: boolean): Promise<void> {
  await adminApi(`/users/${id}`, { method: "PATCH", body: { active } }).catch(ignoreApiRefusal);
  revalidatePath("/admin/users");
}
