"use server";

import { api, ApiError, hasApi } from "@/lib/api";
import { emailPattern, isBot, readLocale, readText } from "@/lib/form-data";

export type ContactState = { status: "idle" | "success" | "error" };

/** Validates the contact form here for a quick answer, then saves it through the API (which validates again). */
export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  if (isBot(formData)) return { status: "success" };
  const message = {
    name: readText(formData, "name", 120),
    email: readText(formData, "email", 200),
    phone: readText(formData, "phone", 40),
    subject: readText(formData, "subject", 40),
    message: readText(formData, "message", 5_000),
    locale: readLocale(formData),
  };
  if (message.name.length < 2 || !emailPattern.test(message.email) || message.message.length < 5) return { status: "error" };
  if (!hasApi()) return { status: "success" };
  try {
    await api("/contact", { method: "POST", body: message });
    return { status: "success" };
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) return { status: "error" };
    throw error;
  }
}
