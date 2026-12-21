/** What the notification endpoints return (plain types, safe to import in client components). */
export type NotificationItem = { id: string; kind: string; category: string; severity: string; title: string; body: string; link: string; read: boolean; createdAt: string; archived?: boolean };

export type NotificationSummary = { total: number; unread: number; byCategory: Record<string, { total: number; today: number }> };

export type NotificationPage = { items: NotificationItem[]; total: number; page: number; pageSize: number; summary: NotificationSummary };

export type NotificationBell = { unread: number; items: NotificationItem[] };

export type PreferenceState = {
  categories: { key: string; label: string }[];
  channels: string[];
  preferences: Record<string, Record<string, boolean>>;
};

export type DeliveryRow = { id: string; channel: "email" | "sms"; kind: string; category: string | null; recipient: string; status: string; attempts: number; lastError: string | null; createdAt: string; sentAt: string | null; nextAttemptAt: string | null };
export type DeliveryPage = { items: DeliveryRow[]; total: number; page: number; pageSize: number };
export type DeliveryHealth = { queued: number; dueNow: number; oldestDueMinutes: number | null; sending: number; dead: number; failed24h: number; sent24h: number; lastHeartbeat: string | null; configProblems: string[]; smtp: { ok: boolean; error?: string } | null };

export type TemplateRow = { key: string; locale: string; subject: string; body: string; custom: boolean };
export type TemplateList = { variables: string[]; templates: TemplateRow[] };
export type EventRow = { key: string; label: string; category: string; audience: "staff" | "sponsor"; permission: string | null; channels: string[] };

/** Relative time ("2 min ago"), falling back to a date after a day. */
export function timeAgo(iso: string, now = Date.now()): string {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Kigali" }).format(new Date(iso));
}
