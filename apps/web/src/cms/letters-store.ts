import "server-only";
import { adminApi } from "@/auth/admin-api";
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

export type StaffNotification = { id: string; kind: string; title: string; body: string; link: string; read: boolean; createdAt: string };
export type NotificationFeed = { unread: number; items: StaffNotification[] };

export function listLetters(status?: LetterStatus): Promise<Letter[]> {
  return adminApi(`/letters${status ? `?status=${status}` : ""}`);
}

/** Opening a letter marks it read (and clears its bell notification). */
export async function getLetter(id: string): Promise<Letter | undefined> {
  if (!isUuid(id)) return undefined;
  return adminApi<Letter>(`/letters/${id}`).catch(() => undefined);
}

export function getNotifications(): Promise<NotificationFeed> {
  return adminApi("/notifications");
}
