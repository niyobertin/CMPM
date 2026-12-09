"use server";

import { api, ApiError } from "@/lib/api";

export type UnsubscribeState = { status: "idle" | "done" | "invalid" };

export async function unsubscribeAction(_state: UnsubscribeState, form: FormData): Promise<UnsubscribeState> {
  try {
    await api("/newsletter/unsubscribe", { method: "POST", body: { email: String(form.get("email") ?? ""), token: String(form.get("token") ?? "") } });
    return { status: "done" };
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) return { status: "invalid" };
    throw error;
  }
}
