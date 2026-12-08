import "server-only";
import type { FundingStatus } from "@cmp/shared/sponsorship";
import { cookies } from "next/headers";
import { api, ApiError } from "@/lib/api";

const COOKIE = "cmp_sponsor";

export type SponsorPortal = {
  name: string;
  children: { id: string; code: string | null; fullName: string; photoUrl: string | null; school: string; className: string; goalMinor: number; funding: { received: number; status: FundingStatus }; updates: { id: string; title: string; body: string; createdAt: string }[]; letters: { id: string; subject: string; status: "sent" | "delivered"; createdAt: string; deliveredAt: string | null }[] }[];
  gifts: { reference: string; amountMinor: number; currency: string; purpose: string; method: string; createdAt: string; receiptNumber: number | null; receiptToken: string; forChild: string | null }[];
};

export async function saveSponsorSession(token: string, expiresAt: string): Promise<void> {
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: new Date(expiresAt) });
}

export async function sponsorToken(): Promise<string | undefined> {
  return (await cookies()).get(COOKIE)?.value;
}

export async function clearSponsorSession(): Promise<void> {
  const token = await sponsorToken();
  if (token) await api("/sponsor/logout", { method: "POST", token }).catch(() => undefined);
  (await cookies()).delete(COOKIE);
}

/** The signed-in sponsor's portal data, or null when signed out or the session expired. */
export async function getSponsorPortal(): Promise<SponsorPortal | null> {
  const token = await sponsorToken();
  if (!token) return null;
  try {
    return await api<SponsorPortal>("/sponsor/me", { token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}
