import "server-only";
import type { ListPage } from "@/lib/list-page";
import { adminApi } from "@/auth/admin-api";
import type { NotificationBell } from "@/lib/notification-types";
import { isUuid } from "./admin-store";

export const letterStatuses = ["new", "read", "delivered"] as const;
export type LetterStatus = (typeof letterStatuses)[number];

export type Letter = {
  id: string;
  subject: string;
  body: string;
  status: LetterStatus;
  locale: string;
  createdAt: string;
  readAt: string | null;
  deliveredAt: string | null;
  studentId: string;
  childName: string;
  childCode: string;
  childPhoto: string | null;
  school: string;
  className: string;
  sponsorName: string;
  sponsorEmail: string | null;
  sponsorPhone: string | null;
};

export type NotificationFeed = NotificationBell;

/** Opening a letter marks it read (and clears its bell notification). */
export async function getLetter(id: string): Promise<Letter | undefined> {
  if (!isUuid(id)) return undefined;
  return adminApi<Letter>(`/letters/${id}`).catch(() => undefined);
}

export function getNotifications(): Promise<NotificationFeed> {
  return adminApi("/notifications");
}

/** One page, filtered and ordered by the API. */
export const listLetterPage = (query: string) => adminApi<ListPage<Letter>>(`/letters${query}`);
