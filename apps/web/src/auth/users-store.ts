import type { Paged } from "@/lib/list-pages";
import "server-only";
import { adminApi } from "./admin-api";
import type { StaffAccount } from "@/lib/api-types";

export type { StaffAccount };

export function listUsers(pages: string): Promise<{ all: StaffAccount[]; pages: { all: Paged<StaffAccount> } }> {
  return adminApi(`/users${pages}`);
}
