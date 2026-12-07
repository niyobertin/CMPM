"use server";

import { api, ApiError, hasApi } from "@/lib/api";
import { emailPattern, isBot, readLocale, readText } from "@/lib/form-data";

export type SubscribeState = { status: "idle" | "success" | "error" };

/** Adds (or re-activates) a newsletter subscriber in the visitor's language, through the API. */
export async function subscribeToNewsletter(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  if (isBot(formData)) return { status: "success" };
  const email = readText(formData, "email", 200).toLowerCase();
  if (!emailPattern.test(email)) return { status: "error" };
  if (!hasApi()) return { status: "success" };
  try {
    await api("/newsletter", { method: "POST", body: { email, locale: readLocale(formData) } });
    return { status: "success" };
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) return { status: "error" };
    throw error;
  }
}
