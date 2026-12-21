"use server";

import type { DonationStatus } from "@cmp/shared/enums";
import { returnPathFromUrl } from "@cmp/shared/donations/return-path";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { api, ApiError, hasApi } from "@/lib/api";
import { isBot, readLocale } from "@/lib/form-data";

export type DonateState = { error?: string; fields?: Record<string, string> };
type Created = { reference: string; token: string; next: { type: "redirect"; url: string } | { type: "approve_on_phone" } | null };

/**
 * Sends the donation to the API (which validates, records it and starts the payment). Card gifts
 * then go to Stripe Checkout, which returns the donor to the status page; mobile money opens it directly.
 */
export async function donate(_state: DonateState, form: FormData): Promise<DonateState> {
  if (isBot(form) || !hasApi()) return { error: "unavailable" };
  const locale = readLocale(form);
  // The page the donor is giving from (the browser tells us in Referer), so they can come back to it after paying.
  const incoming = await headers();
  const returnTo = returnPathFromUrl(incoming.get("referer"), incoming.get("host"));
  let created: Created;
  try {
    created = await api<Created>("/donations", { method: "POST", body: { ...Object.fromEntries(form), locale, ...(returnTo ? { returnTo } : {}) } });
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) return { error: "generic", fields: error.fields };
    // The payment service refused or could not be reached: say so in the form instead of showing the error page.
    console.error("Donation could not be started", error);
    return { error: "serviceDown" };
  }
  if (created.next?.type === "redirect") redirect(created.next.url);
  redirect(`/${locale}/donate/thank-you/${created.reference}?t=${created.token}${returnTo ? `&r=${encodeURIComponent(returnTo)}` : ""}`);
}

/** Polled by the status page while a mobile money payment waits for the donor's PIN. */
export async function checkDonation(reference: string, token: string): Promise<DonationStatus | null> {
  try {
    const donation = await api<{ status: DonationStatus }>(`/donations/${encodeURIComponent(reference)}?t=${encodeURIComponent(token)}`);
    return donation.status;
  } catch {
    return null;
  }
}

/** The donor no longer wants to approve a mobile money request; returns the status the API ended on. */
export async function cancelDonation(reference: string, token: string): Promise<DonationStatus | null> {
  try {
    const donation = await api<{ status: DonationStatus }>(`/donations/${encodeURIComponent(reference)}/cancel?t=${encodeURIComponent(token)}`, { method: "POST" });
    return donation.status;
  } catch {
    return null;
  }
}
