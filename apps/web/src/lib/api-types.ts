import type { EntryStatus, MessageStatus, Role } from "@cmp/shared/enums";
import type { LocalizedText } from "@cmp/shared/localized";

/** Shapes returned by the API (dates arrive as ISO strings). */
export type AdminEntry = {
  id: string;
  type: string;
  slug: string;
  status: EntryStatus;
  sortOrder: number;
  data: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type MediaItem = { id: string; url: string; alt: LocalizedText; width: number | null; height: number | null; createdAt: string; usedBy?: number };

export type ContactMessage = { id: string; name: string; email: string; phone: string | null; subject: string; message: string; locale: string; status: MessageStatus; createdAt: string };

export type Subscriber = { id: string; email: string; locale: string; active: boolean; createdAt: string };

export type StaffAccount = { id: string; name: string; email: string; role: Role; active: boolean; lastLoginAt: string | null; createdAt: string };

export type AuditRow = { id: string; action: string; entity: string; summary: string; createdAt: string; userName: string | null };

export type DashboardSummary = {
  content: Record<string, { published: number; draft: number }>;
  newMessages: number | null;
  subscribers: number | null;
};
