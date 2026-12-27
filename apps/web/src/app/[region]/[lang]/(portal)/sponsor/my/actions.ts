"use server";

import { isLocale } from "@cmp/shared/locales";
import { redirect } from "next/navigation";
import { api, ApiError, hasApi } from "@/lib/api";
import { emailPattern, readLocale, readText } from "@/lib/form-data";
import { clearSponsorSession, saveSponsorSession, sponsorToken } from "@/lib/sponsor-session";

export type AuthState = { status: "idle" | "sent" | "invalid" | "wrongPassword" | "unverified" | "deactivated" | "expired" | "error"; email?: string; fields?: string[] };
type Session = { token: string; expiresAt: string };

const portalPath = (form: FormData) => `/${readLocale(form)}/sponsor/my`;

function failure(error: unknown, email?: string): AuthState {
  if (!(error instanceof ApiError)) return { status: "error" };
  if (error.status === 401) return { status: "wrongPassword", email };
  if (error.status === 403) return { status: error.fields?.email === "unverified" ? "unverified" : "deactivated", email };
  if (error.status === 400 && error.fields) return { status: "invalid", fields: Object.keys(error.fields), email };
  if (error.status === 400) return { status: "expired" };
  return { status: "error" };
}

/** Email + password. On success the session cookie is set and the portal reloads signed in. */
export async function passwordSignIn(_state: AuthState, form: FormData): Promise<AuthState> {
  const email = readText(form, "email", 200).toLowerCase();
  if (!emailPattern.test(email)) return { status: "invalid", fields: ["email"] };
  try {
    const session = await api<Session>("/sponsor/password-login", { method: "POST", body: { email, password: readText(form, "password", 200) } });
    await saveSponsorSession(session.token, session.expiresAt);
  } catch (error) {
    return failure(error, email);
  }
  redirect(portalPath(form));
}

/** New account. The answer is the same whether or not the email already has one (that person gets an email instead). */
export async function register(_state: AuthState, form: FormData): Promise<AuthState> {
  const email = readText(form, "email", 200).toLowerCase();
  if (readText(form, "company")) return { status: "sent", email };
  const body = { name: readText(form, "name", 120), email, password: readText(form, "password", 200), locale: readLocale(form) };
  try {
    await api("/sponsor/register", { method: "POST", body });
  } catch (error) {
    return failure(error, email);
  }
  return { status: "sent", email };
}

/** Emails a one-time link: "link" signs in without a password, "reset" lets the sponsor choose a new one. */
export async function requestLink(_state: AuthState, form: FormData): Promise<AuthState> {
  const email = readText(form, "email", 200).toLowerCase();
  if (!emailPattern.test(email)) return { status: "invalid", fields: ["email"] };
  if (readText(form, "company")) return { status: "sent", email };
  const path = readText(form, "kind", 10) === "reset" ? "/sponsor/forgot" : "/sponsor/login";
  if (hasApi()) await api(path, { method: "POST", body: { email, locale: readLocale(form) } }).catch(() => undefined);
  return { status: "sent", email };
}

/** Sends the account confirmation link again. */
export async function resendVerification(_state: AuthState, form: FormData): Promise<AuthState> {
  const email = readText(form, "email", 200).toLowerCase();
  if (hasApi()) await api("/sponsor/resend-verification", { method: "POST", body: { email, locale: readLocale(form) } }).catch(() => undefined);
  return { status: "sent", email };
}

/** New password from the emailed reset link; signs the sponsor in. */
export async function resetPassword(_state: AuthState, form: FormData): Promise<AuthState> {
  try {
    const session = await api<Session>("/sponsor/reset", { method: "POST", body: { token: readText(form, "token", 200), password: readText(form, "password", 200) } });
    await saveSponsorSession(session.token, session.expiresAt);
  } catch (error) {
    return failure(error);
  }
  redirect(portalPath(form));
}

export async function sponsorSignOut(form: FormData): Promise<void> {
  await clearSponsorSession();
  redirect(portalPath(form));
}

export async function sponsorIdleSignOut(locale: string): Promise<void> {
  await clearSponsorSession();
  redirect(`/${isLocale(locale) ? locale : "en"}/sponsor/my?idle=1`);
}

/** Keeps the session open while the sponsor is active on a page that sends nothing. */
export async function keepSponsorAlive(locale: string): Promise<void> {
  const token = await sponsorToken();
  try {
    await api("/sponsor/notification-preferences", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await sponsorIdleSignOut(locale);
  }
}

/** Turns one category of optional email on or off for the signed-in sponsor. */
export async function setNotificationPreference(category: string, enabled: boolean): Promise<void> {
  const token = await sponsorToken();
  if (!token) return;
  await api("/sponsor/notification-preferences", { method: "PUT", token, body: { category, channel: "email", enabled } });
}
