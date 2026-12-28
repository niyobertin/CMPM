"use server";

import { revalidatePath } from "next/cache";
import { saveSession, sessionToken } from "@/auth/session";
import { api } from "@/lib/api";
import { failure, success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

/** Changes the password; the API signs out other devices and returns a fresh session. */
export async function changePasswordAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const next = String(form.get("next") ?? "");
  if (next !== form.get("confirm")) return failure("The new passwords don't match.");
  return fromApi(async () => {
    const token = await sessionToken();
    const session = await api<{ token: string; expiresAt: string }>("/auth/password", { method: "POST", token, body: { current: String(form.get("current") ?? ""), next } });
    await saveSession(session.token, session.expiresAt);
    revalidatePath("/admin", "layout");
    return success("Password changed. Other devices have been signed out.");
  });
}

/** Saves the signed-in person's own name, email, phone and job title. */
export async function updateProfileAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const text = (key: string) => String(form.get(key) ?? "");
  return fromApi(async () => {
    const token = await sessionToken();
    await api("/auth/me", { method: "PATCH", token, body: { name: text("name"), email: text("email"), phone: text("phone"), jobTitle: text("jobTitle"), current: text("current") } });
    revalidatePath("/admin", "layout");
    return success("Profile saved.");
  });
}
