import "server-only";
import { adminApi } from "./admin-api";
import type { StaffAccount } from "@/lib/api-types";

export type { StaffAccount };

export function listUsers(): Promise<StaffAccount[]> {
  return adminApi("/users");
}
