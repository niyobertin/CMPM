import "server-only";
import type { ListPage } from "@/lib/list-page";
import type { Paged } from "@/lib/list-pages";
import { adminApi } from "@/auth/admin-api";
import type { DonationDetail, DonationRow, DonationSummary, GiftDetail, GiftRow, OutstandingRow, Report, ReportTablePage, SettlementDetail, SettlementRow } from "@/lib/api-types";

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
export const getDonation = (id: string, pages = "") => adminApi<DonationDetail>(`/donations/${id}${pages}`);
export const getGift = (id: string, pages = "") => adminApi<GiftDetail>(`/gifts/${id}${pages}`);
export const getReport = (query: string) => adminApi<Report>(`/reports${query}`);
export const getReportTable = (query: string) => adminApi<ReportTablePage>(`/reports/table${query}`);
export const listSettlements = () => adminApi<SettlementRow[]>("/settlements");
export const getSettlement = (id: string, pages = "") => adminApi<SettlementDetail>(`/settlements/${id}${pages}`);
export const listOutstanding = (pages: string) => adminApi<{ all: OutstandingRow[]; pages: { all: Paged<OutstandingRow> } }>(`/reconciliation/outstanding${pages}`);

/** One page, filtered and ordered by the API. */
export const listGiftPage = (query: string) => adminApi<ListPage<GiftRow>>(`/gifts${query}`);
