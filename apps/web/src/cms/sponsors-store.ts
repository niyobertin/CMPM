import "server-only";
import { adminApi } from "@/auth/admin-api";
import type { SponsorDetail, SponsorList, SponsorshipDetail, SponsorshipList } from "@/lib/api-types";

export const sponsorFilterKeys = ["q", "type", "status", "sort", "page", "pageSize"];
export const sponsorshipFilterKeys = ["q", "status", "paymentStatus", "frequency", "currency", "sort", "page", "pageSize"];

export function listSponsors(query: string): Promise<SponsorList> {
  return adminApi<SponsorList>(`/sponsors${query ? `?${query}` : "?page=1"}`);
}

export function getSponsor(id: string, pages = ""): Promise<SponsorDetail> {
  return adminApi<SponsorDetail>(`/sponsors/${id}${pages}`);
}

export function listSponsorships(query: string): Promise<SponsorshipList> {
  return adminApi<SponsorshipList>(`/sponsorships${query}`);
}

export function getSponsorship(id: string, pages = ""): Promise<SponsorshipDetail> {
  return adminApi<SponsorshipDetail>(`/sponsorships/${id}${pages}`);
}

/** Sponsor choices for the create form (first 200, newest first). */
export async function sponsorOptions() {
  const list = await listSponsors("?page=1&pageSize=200");
  return list.sponsors.map(({ id, name, email, accountType }) => ({ id, name, email, accountType }));
}
