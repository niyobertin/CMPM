"use server";

import { adminApi } from "@/auth/admin-api";
import type { StudentRow } from "@/lib/api-types";
import type { Paged } from "@/lib/list-pages";
import type { View } from "./children-view";

/** One page of the children matching the filters; the API filters, sorts and pages. */
export async function childrenPage({ query, ...view }: View, page: number, pageSize: number): Promise<Paged<StudentRow>> {
  const search = new URLSearchParams({ ...view, q: query, pages: `matching:${page}:${pageSize}` });
  const answer = await adminApi<{ pages: { matching: Paged<StudentRow> } }>(`/students?${search}`);
  return answer.pages.matching;
}
