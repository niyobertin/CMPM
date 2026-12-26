import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { DonationDetail, DonationRow, DonationSummary, GiftDetail, GiftRow, OutstandingRow, Report, SettlementDetail, SettlementRow } from "@/lib/api-types";

/** Keeps only known filter keys, so the query string sent to the API is predictable. */
export function filterQuery(params: Record<string, string | undefined>, keys: string[]): string {
  const query = new URLSearchParams();
  for (const key of keys) if (params[key]) query.set(key, params[key]!);
  const text = query.toString();
  return text ? `?${text}` : "";
}

export const donationFilterKeys = ["scope", "status", "method", "campaign", "from", "to", "q", "tests"];

export const listDonations = (query: string) => adminApi<DonationRow[]>(`/donations${query}`);
export const getDonationSummary = (query: string) => adminApi<DonationSummary>(`/donations/summary${query}`);
export const getDonation = (id: string) => adminApi<DonationDetail>(`/donations/${id}`);
export const listGifts = (status?: string) => adminApi<GiftRow[]>(`/gifts${status ? `?status=${status}` : ""}`);
export const getGift = (id: string) => adminApi<GiftDetail>(`/gifts/${id}`);
export const getReport = (query: string) => adminApi<Report>(`/reports${query}`);
export const listSettlements = () => adminApi<SettlementRow[]>("/settlements");
export const getSettlement = (id: string) => adminApi<SettlementDetail>(`/settlements/${id}`);
export const listOutstanding = () => adminApi<OutstandingRow[]>("/reconciliation/outstanding");
