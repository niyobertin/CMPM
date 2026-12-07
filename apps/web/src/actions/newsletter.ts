"use server";

export type SubscribeState = { status: "idle" | "success" | "error" };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validates a newsletter sign-up. TODO(api): POST /api/v1/newsletter/subscribe with the locale. */
export async function subscribeToNewsletter(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  const email = String(formData.get("email") ?? "").trim();
  return { status: emailPattern.test(email) ? "success" : "error" };
}
