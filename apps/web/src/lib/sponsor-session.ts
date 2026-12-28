import type { Paged } from "./list-pages";
import "server-only";
import type { FundingStatus } from "@cmp/shared/sponsorship";
import { cookies } from "next/headers";
import { api, ApiError, hasApi } from "@/lib/api";

const COOKIE = "cmp_sponsor";

export type MoneyTotal = { currency: string; amountMinor: number };
export type PaymentStatus = "succeeded" | "pending" | "failed" | "rejected";
export type SponsorshipState = "pending" | "active" | "paused" | "completed" | "cancelled" | "archived";

export type SponsoredChild = {
  id: string;
  code: string | null;
  fullName: string;
  age: number | null;
  sponsorship: { amountMinor: number; currency: string; frequency: "once" | "monthly"; status: SponsorshipState; startedAt: string | null } | null;
  paymentStatus: PaymentStatus | null;
  photoUrl: string | null;
  school: string;
  className: string;
  goalMinor: number;
  funding: { received: number; status: FundingStatus };
  /** What this sponsor has given to the child, per currency. */
  given: MoneyTotal[];
  /** Date of this sponsor's first confirmed gift to the child. */
  since: string | null;
  updates: { id: string; title: string; body: string; createdAt: string }[];
  letters: { id: string; subject: string; status: "sent" | "delivered"; createdAt: string; deliveredAt: string | null }[];
};

export type SponsorGift = {
  reference: string;
  amountMinor: number;
  currency: string;
  purpose: string;
  method: string;
  frequency: "once" | "monthly";
  status: PaymentStatus;
  createdAt: string;
  receiptNumber: number | null;
  /** Only confirmed gifts have a receipt. */
  receiptToken: string | null;
  forChild: string | null;
  rejectionReason: string | null;
};

export type SponsorAccountSummary = {
  /** Language of emails and receipts. */
  locale: string;
  hasPassword: boolean;
  google: boolean;
  memberSince: string | null;
  lastLoginAt: string | null;
  lettersSent: number;
};

export type SponsorPortal = {
  name: string;
  email: string;
  account: SponsorAccountSummary;
  /** Confirmed gifts only, per currency. */
  totals: MoneyTotal[];
  activeSponsorships: number;
  children: SponsoredChild[];
  gifts: SponsorGift[];
  /** Present when one page of each history was asked for. */
  pages?: { payments: Paged<SponsorGift>; receipts: Paged<SponsorGift> };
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

/** The signed-in sponsor's portal data, or null when signed out, the session expired or no API is configured (so the sign-in card still shows). */
export async function getSponsorPortal(pages = ""): Promise<SponsorPortal | null> {
  const token = await sponsorToken();
  if (!token || !hasApi()) return null;
  try {
    return await api<SponsorPortal>(`/sponsor/me${pages}`, { token });
  } catch (error) {
    // 403: the account was deactivated while signed in; show the sign-in card, not an error page.
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

export type SponsorNotice = { id: string; kind: string; category: string; severity: string; title: string; body: string; link: string; read: boolean; createdAt: string };
export type SponsorNotificationFeed = { unread: number; items: SponsorNotice[] };

/** The sponsor's stored notifications (latest first) and how many are unread. */
export async function getSponsorNotifications(): Promise<SponsorNotificationFeed> {
  const token = await sponsorToken();
  if (!token || !hasApi()) return { unread: 0, items: [] };
  return api<SponsorNotificationFeed>("/sponsor/notifications?pageSize=20", { token }).catch(() => ({ unread: 0, items: [] }));
}

export async function getSponsorPreferences(): Promise<Record<string, Record<string, boolean>>> {
  const token = await sponsorToken();
  if (!token || !hasApi()) return {};
  return api<{ preferences: Record<string, Record<string, boolean>> }>("/sponsor/notification-preferences", { token }).then((data) => data.preferences).catch(() => ({}));
}
