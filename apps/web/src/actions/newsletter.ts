"use server";

import { getDb, hasDatabase } from "@/db/client";
import { newsletterSubscribers } from "@/db/schema";
import { emailPattern, isBot, readLocale, readText } from "@/lib/form-data";

export type SubscribeState = { status: "idle" | "success" | "error" };

/** Adds (or re-activates) a newsletter subscriber in the visitor's language. */
export async function subscribeToNewsletter(_prev: SubscribeState, formData: FormData): Promise<SubscribeState> {
  if (isBot(formData)) return { status: "success" };
  const email = readText(formData, "email", 200).toLowerCase();
  if (!emailPattern.test(email)) return { status: "error" };

  if (hasDatabase()) {
    const locale = readLocale(formData);
    await getDb()
      .insert(newsletterSubscribers)
      .values({ email, locale })
      .onConflictDoUpdate({ target: newsletterSubscribers.email, set: { active: true, locale } });
  }
  return { status: "success" };
}
