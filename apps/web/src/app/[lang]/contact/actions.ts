"use server";

import { getDb, hasDatabase } from "@/db/client";
import { contactMessages } from "@/db/schema";
import { emailPattern, isBot, readLocale, readText } from "@/lib/form-data";

export type ContactState = { status: "idle" | "success" | "error" };

const subjects = ["general", "donation", "sponsorship", "volunteer", "partnership"];

/** Validates the contact form and saves it to the admin inbox. */
export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  if (isBot(formData)) return { status: "success" };

  const message = {
    name: readText(formData, "name", 120),
    email: readText(formData, "email", 200).toLowerCase(),
    phone: readText(formData, "phone", 40) || null,
    subject: subjects.includes(readText(formData, "subject")) ? readText(formData, "subject") : "general",
    message: readText(formData, "message", 5_000),
    locale: readLocale(formData),
  };
  const isValid = message.name.length > 1 && emailPattern.test(message.email) && message.message.length > 4;
  if (!isValid) return { status: "error" };

  if (hasDatabase()) await getDb().insert(contactMessages).values(message);
  return { status: "success" };
}
