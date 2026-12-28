import "server-only";
import type { Paged } from "@/lib/list-pages";
import type { ListPage } from "@/lib/list-page";
import type { MessageStatus } from "@cmp/shared/enums";
import { adminApi } from "@/auth/admin-api";
import type { AuditRow, ContactMessage, ContactReply, NewsletterCampaignRow, Subscriber } from "@/lib/api-types";

export type { ContactMessage, Subscriber };

export function listMessages(status?: MessageStatus): Promise<ContactMessage[]> {
  return adminApi(`/messages${status ? `?status=${status}` : ""}`);
}

export function listReplies(messageId: string): Promise<ContactReply[]> {
  return adminApi(`/messages/${messageId}/replies`);
}

export function listSubscribers(): Promise<Subscriber[]> {
  return adminApi("/subscribers");
}

/** Latest audit events; `entityId` narrows them to the history of one record (e.g. one donation). */
export function listAudit(limit = 100, entityId?: string): Promise<AuditRow[]> {
  return adminApi(`/audit?limit=${limit}${entityId ? `&entityId=${encodeURIComponent(entityId)}` : ""}`);
}

export function listNewsletters(): Promise<{ campaigns: NewsletterCampaignRow[]; emailMode: "smtp" | "preview" | "off" }> {
  return adminApi("/newsletters");
}

/** One page, filtered and ordered by the API. */
export const listMessagePage = (query: string) => adminApi<ListPage<ContactMessage>>(`/messages${query}`);

export type AuditPage = Paged<AuditRow> & { all: number; signIns: number; people: number };
export const listAuditPage = (query: string) => adminApi<AuditPage>(`/audit${query}`);
