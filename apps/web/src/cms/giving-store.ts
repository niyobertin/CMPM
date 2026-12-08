import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { DonationDetail, DonationRow, GiftDetail, GiftRow, Report } from "@/lib/api-types";

/** Keeps only known filter keys, so the query string sent to the API is predictable. */
export function filterQuery(params: Record<string, string | undefined>, keys: string[]): string {
  const query = new URLSearchParams();
  for (const key of keys) if (params[key]) query.set(key, params[key]!);
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const donationFilterKeys = ["status", "method", "from", "to", "q", "tests"];

export const listDonations = (query: string) => adminApi<DonationRow[]>(`/donations${query}`);
export const getDonation = (id: string) => adminApi<DonationDetail>(`/donations/${id}`);
export const listGifts = (status?: string) => adminApi<GiftRow[]>(`/gifts${status ? `?status=${status}` : ""}`);
export const getGift = (id: string) => adminApi<GiftDetail>(`/gifts/${id}`);
export const getReport = (query: string) => adminApi<Report>(`/reports${query}`);
