import type { Permission } from "./permissions";

/** Notification categories shown as tabs and used for preferences. */
export const notificationCategories = ["payment", "sponsorship", "child", "message", "system"] as const;
export type NotificationCategory = (typeof notificationCategories)[number];

export const notificationChannels = ["in_app", "email", "sms"] as const;
export type NotificationChannel = (typeof notificationChannels)[number];

export const notificationSeverities = ["info", "success", "warning", "critical"] as const;
export type NotificationSeverity = (typeof notificationSeverities)[number];

/** Who an event is for: staff (by permission), the sponsor/donor it concerns, or both. */
export type NotificationAudience = "staff" | "sponsor";

export type NotificationEvent = {
  category: NotificationCategory;
  audience: NotificationAudience;
  /** Staff events reach active users whose role has this permission (never a hard-coded address). */
  permission?: Permission;
  severity: NotificationSeverity;
  /** Transactional: always delivered by email (receipts, failures), preferences only cover in-app/SMS. */
  transactional?: boolean;
  /** Channels the event may use. SMS is only for short, critical, non-private messages. */
  channels: readonly NotificationChannel[];
  label: string;
};

/**
 * Every notification event the platform can actually detect. Add new events here: the recipient
 * rules, preferences and the delivery monitor all read from this one list.
 */
export const notificationEvents = {
  "payment.submitted": { category: "payment", audience: "staff", permission: "donations:read", severity: "info", channels: ["in_app", "email"], label: "Sponsorship payment waiting" },
  "payment.received": { category: "payment", audience: "staff", permission: "donations:read", severity: "success", channels: ["in_app", "email"], label: "Payment received" },
  "payment.failed": { category: "payment", audience: "staff", permission: "donations:read", severity: "warning", channels: ["in_app", "email"], label: "Payment failed" },
  "payment.renewal-failed": { category: "payment", audience: "staff", permission: "donations:read", severity: "warning", channels: ["in_app", "email"], label: "Recurring payment failed" },
  "payment.reversed": { category: "payment", audience: "staff", permission: "donations:read", severity: "warning", channels: ["in_app"], label: "Payment reversed" },
  "gift.offered": { category: "payment", audience: "staff", permission: "donations:read", severity: "info", channels: ["in_app", "email"], label: "In-kind offer" },
  "sponsorship.started": { category: "sponsorship", audience: "staff", permission: "sponsorship:read", severity: "success", channels: ["in_app", "email"], label: "New sponsorship" },
  "sponsorship.cancelled": { category: "sponsorship", audience: "staff", permission: "sponsorship:read", severity: "warning", channels: ["in_app"], label: "Sponsorship ended" },
  "sponsorship.past-due": { category: "sponsorship", audience: "staff", permission: "sponsorship:read", severity: "warning", channels: ["in_app", "email"], label: "Sponsorship payment overdue" },
  "child.letter": { category: "child", audience: "staff", permission: "sponsorship:read", severity: "info", channels: ["in_app", "email"], label: "Letter from a sponsor" },
  "message.contact": { category: "message", audience: "staff", permission: "inbox:read", severity: "info", channels: ["in_app", "email"], label: "Contact message" },
  "system.outbox-backlog": { category: "system", audience: "staff", permission: "settings:write", severity: "warning", channels: ["in_app", "email"], label: "Message backlog" },
  "system.outbox-dead": { category: "system", audience: "staff", permission: "settings:write", severity: "critical", channels: ["in_app", "email"], label: "Messages could not be delivered" },
  "system.smtp-misconfigured": { category: "system", audience: "staff", permission: "settings:write", severity: "critical", channels: ["in_app"], label: "Email is not configured" },
  "system.worker-stale": { category: "system", audience: "staff", permission: "settings:write", severity: "critical", channels: ["in_app"], label: "Sender stopped" },
  "sponsor.payment-received": { category: "payment", audience: "sponsor", severity: "success", transactional: true, channels: ["in_app", "email", "sms"], label: "Payment received" },
  "sponsor.payment-failed": { category: "payment", audience: "sponsor", severity: "warning", transactional: true, channels: ["in_app", "email", "sms"], label: "Payment failed" },
  "sponsor.renewal-upcoming": { category: "sponsorship", audience: "sponsor", severity: "info", channels: ["in_app", "email"], label: "Upcoming renewal" },
  "sponsor.payment-reminder": { category: "sponsorship", audience: "sponsor", severity: "warning", channels: ["in_app", "email"], label: "Late payment reminder" },
  "sponsor.child-update": { category: "child", audience: "sponsor", severity: "info", channels: ["in_app", "email"], label: "Child update" },
  "sponsor.letter-delivered": { category: "child", audience: "sponsor", severity: "info", channels: ["in_app", "email"], label: "Letter delivered" },
} as const satisfies Record<string, NotificationEvent>;

export type NotificationEventType = keyof typeof notificationEvents;

export const categoryLabels: Record<NotificationCategory, string> = {
  payment: "Payments",
  sponsorship: "Sponsorships",
  child: "Child updates",
  message: "Messages",
  system: "System",
};

export function isEventType(value: string): value is NotificationEventType {
  return value in notificationEvents;
}

/** Legacy `kind` values stored before the catalog existed, mapped to a category. */
export function categoryOfKind(kind: string): NotificationCategory {
  if (isEventType(kind)) return notificationEvents[kind].category;
  const legacy: Record<string, NotificationCategory> = { "new-payment": "payment", "gift-offer": "payment", "child-letter": "child", "contact-message": "message" };
  return legacy[kind] ?? "system";
}

/** Outbox statuses. `sending` = claimed by a worker; `dead` = gave up after the maximum attempts. */
export const outboxStatuses = ["queued", "sending", "sent", "failed", "dead", "skipped"] as const;
export type OutboxStatus = (typeof outboxStatuses)[number];

/** Preferences: which optional categories each channel carries. Transactional events ignore "off" for email. */
export const preferenceDefaults: Record<NotificationChannel, boolean> = { in_app: true, email: true, sms: false };
