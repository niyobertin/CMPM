"use server";

import { redirect } from "next/navigation";
import { api, hasApi } from "@/lib/api";
import { emailPattern, readLocale, readText } from "@/lib/form-data";
import { clearSponsorSession } from "@/lib/sponsor-session";

export type LinkState = { status: "idle" | "sent" | "invalid" };

/** Asks the API to email a sign-in link. The answer never reveals whether the email is a donor. */
export async function requestSignInLink(_state: LinkState, form: FormData): Promise<LinkState> {
  const email = readText(form, "email", 200).toLowerCase();
  if (!emailPattern.test(email)) return { status: "invalid" };
  if (hasApi()) await api("/sponsor/login", { method: "POST", body: { email, locale: readLocale(form) } });
  return { status: "sent" };
}

export async function sponsorSignOut(form: FormData): Promise<void> {
  await clearSponsorSession();
  redirect(`/${readLocale(form)}/sponsor/my`);
}
