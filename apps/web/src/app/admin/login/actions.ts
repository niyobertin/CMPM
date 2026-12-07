"use server";

import { redirect } from "next/navigation";
import { clearSession, saveSession } from "@/auth/session";
import { api, ApiError } from "@/lib/api";
import { failure, type ActionState } from "../action-state";

type LoginResponse = { token: string; expiresAt: string };

/** Signs in through the API (which handles lockout and auditing) and keeps the token in an httpOnly cookie. */
export async function signIn(_state: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return failure("Email or password is incorrect.");
  try {
    const session = await api<LoginResponse>("/auth/login", { method: "POST", body: { email, password } });
    await saveSession(session.token, session.expiresAt);
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return failure(error.message);
    throw error;
  }
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  await clearSession();
  redirect("/admin/login");
}
