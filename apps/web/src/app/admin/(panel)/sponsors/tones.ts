import type { BadgeTone } from "@/components/admin/status-badge";

export const statusTone: Record<string, BadgeTone> = {
  active: "active",
  pending: "pending",
  inactive: "inactive",
  archived: "archived",
};

export const paymentTone: Record<string, BadgeTone> = {
  paid: "succeeded",
  due: "offered",
  overdue: "pending",
  past_due: "failed",
  pending: "pending",
  failed: "failed",
  none: "draft",
};

export const sponsorshipStatusTone: Record<string, BadgeTone> = {
  pending: "pending",
  active: "active",
  paused: "pending",
  completed: "approved",
  cancelled: "cancelled",
  archived: "archived",
};
