"use server";

import { refresh } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { readLocale, readText } from "@/lib/form-data";
import { sponsorToken } from "@/lib/sponsor-session";

export type ProfileState = { status: "idle" | "saved" | "invalid" | "wrongPassword" | "mismatch" | "error"; fields?: string[] };

function failure(error: unknown): ProfileState {
  if (error instanceof ApiError && error.status === 400 && error.fields) return { status: "invalid", fields: Object.keys(error.fields) };
  if (error instanceof ApiError && error.status === 400) return { status: "wrongPassword" };
  return { status: "error" };
}

/** Saves the sponsor's name and the language their emails and receipts come in. */
export async function updateProfile(_state: ProfileState, form: FormData): Promise<ProfileState> {
  try {
    await api("/sponsor/profile", { method: "PATCH", token: await sponsorToken(), body: { name: readText(form, "name", 120), locale: readLocale(form) } });
  } catch (error) {
    return failure(error);
  }
  refresh();
  return { status: "saved" };
}

/** Sets or changes the password; the API signs out every other device. */
export async function changePassword(_state: ProfileState, form: FormData): Promise<ProfileState> {
  const password = readText(form, "password", 200);
  if (password !== readText(form, "confirm", 200)) return { status: "mismatch", fields: ["confirm"] };
  try {
    await api("/sponsor/password", { method: "POST", token: await sponsorToken(), body: { current: readText(form, "current", 200), password } });
  } catch (error) {
    return failure(error);
  }
  refresh();
  return { status: "saved" };
}
