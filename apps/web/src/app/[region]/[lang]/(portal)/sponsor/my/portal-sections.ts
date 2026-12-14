import { Bell, FileText, HandCoins, HeartHandshake, LayoutGrid, UserRound, Users, Wallet, type LucideIcon } from "lucide-react";

export const portalSections = ["dashboard", "discover", "children", "programmes", "payments", "receipts", "notifications", "profile"] as const;
export type PortalSection = (typeof portalSections)[number];

/** Sidebar groups, in the same spirit as the staff dashboard's grouped menu. */
export const sectionGroups = [
  { id: "overview", sections: ["dashboard"] },
  { id: "sponsorship", sections: ["discover", "children", "programmes"] },
  { id: "giving", sections: ["payments", "receipts"] },
  { id: "account", sections: ["notifications", "profile"] },
] as const satisfies { id: string; sections: readonly PortalSection[] }[];

export const sectionIcons: Record<PortalSection, LucideIcon> = {
  dashboard: LayoutGrid,
  discover: Users,
  children: HeartHandshake,
  programmes: HandCoins,
  payments: Wallet,
  receipts: FileText,
  notifications: Bell,
  profile: UserRound,
};

export function toPortalSection(value: string | undefined): PortalSection {
  return portalSections.find((section) => section === value) ?? "dashboard";
}

export const sectionHref = (section: PortalSection) => (section === "dashboard" ? "/sponsor/my" : `/sponsor/my?tab=${section}`);
