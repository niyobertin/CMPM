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

/** Role and active status in one save; the API keeps at least one active administrator. */
export async function updateUserAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  const role = String(form.get("role")) as Role;
  if (!roles.includes(role)) return { ok: false, message: "Choose a role." };
  return fromApi(async () => {
    await adminApi(`/users/${id}`, { method: "PATCH", body: { role, active: form.get("active") === "true" } });
    revalidatePath("/admin/users");
    return success("Saved.");
  });
}
