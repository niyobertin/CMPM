import "server-only";
import type { Role } from "@cmp/shared/enums";
import { cookies } from "next/headers";
import { cache } from "react";
import { api, ApiError, hasApi } from "@/lib/api";
import { SESSION_COOKIE_NAME } from "./cookie";

export type StaffUser = { id: string; name: string; email: string; role: Role; phone?: string | null; jobTitle?: string | null; passwordTemporary?: boolean };

/** The API session token from the httpOnly cookie, if any. */
export async function sessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE_NAME)?.value;
}

/** Stores the token the API issued after sign-in (httpOnly: page scripts can never read it). */
export async function saveSession(token: string, expiresAt: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function clearSession(): Promise<void> {
  const token = await sessionToken();
  if (token) await api("/auth/logout", { method: "POST", token }).catch(() => undefined);
  (await cookies()).delete(SESSION_COOKIE_NAME);
}

/** The signed-in staff member (checked by the API), or null. Deduplicated per request. */
export const getSessionUser = cache(async (): Promise<StaffUser | null> => {
  const token = await sessionToken();
  if (!token || !hasApi()) return null;
  try {
    return await api<StaffUser>("/auth/me", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});
