"use server";

import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { readLocale, readText } from "@/lib/form-data";
import { sponsorToken } from "@/lib/sponsor-session";

export type LetterState = { status: "idle" | "sent" | "limit" | "error" | "signedOut"; fields?: Record<string, string> };

/** Sends a sponsor's letter to a child they support (through the API, which notifies staff). */
export async function sendLetterAction(_state: LetterState, form: FormData): Promise<LetterState> {
  const token = await sponsorToken();
  if (!token) return { status: "signedOut" };
  const body = { studentId: readText(form, "studentId", 60), subject: readText(form, "subject", 120), body: readText(form, "body", 4000), locale: readLocale(form) };
  try {
    await api("/sponsor/letters", { method: "POST", token, body });
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) return { status: "limit" };
    if (error instanceof ApiError && error.status === 401) return { status: "signedOut" };
    return { status: "error", fields: error instanceof ApiError ? error.fields : undefined };
  }
  revalidatePath(`/${body.locale}/sponsor/my`);
  return { status: "sent" };
}
