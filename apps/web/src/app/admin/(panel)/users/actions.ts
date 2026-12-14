"use server";

import { roles, type Role } from "@cmp/shared/enums";
import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

export async function createUserAction(_state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    const user = await adminApi<{ name: string }>("/users", { method: "POST", body: Object.fromEntries(form) });
    revalidatePath("/admin/users");
    return success(`Account created. Share the password with ${user.name} securely; they can change it under “My account”.`);
  });
}

/** Name, email and (for others) role, status and an optional new password; the API keeps at least one active administrator. */
export async function updateUserAction(id: string, isSelf: boolean, _state: ActionState, form: FormData): Promise<ActionState> {
  const body: Record<string, unknown> = { name: String(form.get("name") ?? ""), email: String(form.get("email") ?? "") };
  if (!isSelf) {
    const role = String(form.get("role")) as Role;
    if (!roles.includes(role)) return { ok: false, message: "Choose a role." };
    body.role = role;
    body.active = form.get("active") === "true";
    const password = String(form.get("password") ?? "");
    if (password) body.password = password;
  }
  return fromApi(async () => {
    await adminApi(`/users/${id}`, { method: "PATCH", body });
    revalidatePath("/admin/users");
    return success(body.password ? "Saved. Share the new password securely; they were signed out everywhere." : "Saved.");
  });
}
