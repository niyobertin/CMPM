"use server";

import { adminApi } from "@/auth/admin-api";

export type SearchHit = { kind: "content" | "message" | "staff"; title: string; subtitle: string; href: string };

export async function searchAdmin(query: string): Promise<SearchHit[]> {
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  return adminApi<SearchHit[]>(`/search?q=${encodeURIComponent(q)}`);
}
