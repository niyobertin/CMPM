import { Bell, CreditCard, HeartHandshake, Mail, Settings, TriangleAlert, Users, type LucideIcon } from "lucide-react";
import type { NotificationItem } from "@/lib/notification-types";

const categoryIcons: Record<string, LucideIcon> = { payment: CreditCard, sponsorship: HeartHandshake, child: Users, message: Mail, system: Settings };

const severityTones: Record<string, string> = {
  success: "bg-success/10 text-success",
  warning: "bg-accent-500/15 text-accent-700",
  critical: "bg-danger/10 text-danger",
  info: "bg-brand-50 text-brand-700",
};

/** Icon and tint for a notification: warnings and critical alerts look different from routine ones. */
export function visualsFor(item: Pick<NotificationItem, "category" | "severity">): { Icon: LucideIcon; tone: string } {
  const Icon = item.severity === "critical" || item.severity === "warning" ? TriangleAlert : (categoryIcons[item.category] ?? Bell);
  return { Icon, tone: severityTones[item.severity] ?? severityTones.info };
}

export const categoryTabs = [
  { id: "", label: "All" },
  { id: "payment", label: "Payments" },
  { id: "sponsorship", label: "Sponsorships" },
  { id: "child", label: "Children" },
  { id: "message", label: "Messages" },
  { id: "system", label: "System" },
] as const;
