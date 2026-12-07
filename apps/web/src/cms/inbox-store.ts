import "server-only";
import type { MessageStatus } from "@cmp/shared/enums";
import { adminApi } from "@/auth/admin-api";
import type { AuditRow, ContactMessage, Subscriber } from "@/lib/api-types";

export type { ContactMessage, Subscriber };

export function listMessages(status?: MessageStatus): Promise<ContactMessage[]> {
  return adminApi(`/messages${status ? `?status=${status}` : ""}`);
}

export function listSubscribers(): Promise<Subscriber[]> {
  return adminApi("/subscribers");
}

export function listAudit(limit = 100): Promise<AuditRow[]> {
  return adminApi(`/audit?limit=${limit}`);
}
