"use server";

import { api, ApiError } from "@/lib/api";
import { failure, success, type ActionState } from "../action-state";

async function send(path: string, body: Record<string, string>, done: string): Promise<ActionState> {
  try {
    await api(path, { method: "POST", body });
    return success(done);
  } catch (error) {
    if (error instanceof ApiError) return failure(error.fields?.password ?? error.fields?.email ?? error.message);
    throw error;
  }
}

/** The answer is the same whether or not the address has an account. */
export async function forgotPasswordAction(_state: ActionState, form: FormData): Promise<ActionState> {
  return send("/auth/forgot-password", { email: String(form.get("email") ?? "").trim() }, "If a staff account uses that address, we've emailed it a link. It works for 30 minutes.");
}

export async function resetPasswordAction(_state: ActionState, form: FormData): Promise<ActionState> {
  const password = String(form.get("password") ?? "");
  if (password !== form.get("confirm")) return failure("The new passwords don't match.");
  return send("/auth/reset-password", { token: String(form.get("token") ?? ""), password }, "Your password is changed. You can sign in with it now.");
}
