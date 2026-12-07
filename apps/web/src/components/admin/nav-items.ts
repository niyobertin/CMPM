import type { Permission } from "@cmp/shared/permissions";
import { contentTypes, resources } from "@cmp/shared/resources";

export type NavIcon =
  | "dashboard" | "news" | "events" | "programmes" | "campaigns" | "testimonials" | "team" | "gallery" | "partners"
  | "media" | "messages" | "subscribers" | "settings" | "users" | "audit" | "account";

export type NavItem = { href: string; label: string; icon: NavIcon; permission: Permission };
export type NavGroup = { label: string; items: NavItem[] };

export const adminNav: NavGroup[] = [
  { label: "", items: [{ href: "/admin", label: "Dashboard", icon: "dashboard", permission: "content:read" }] },
  {
    label: "Website content",
    items: [
      ...contentTypes.map((type) => ({
        href: `/admin/content/${type}`,
        label: resources[type].label,
        icon: type,
        permission: "content:read" as const,
      })),
      { href: "/admin/media", label: "Media library", icon: "media", permission: "content:read" },
    ],
  },
  {
    label: "Inbox",
    items: [
      { href: "/admin/messages", label: "Contact messages", icon: "messages", permission: "inbox:read" },
      { href: "/admin/subscribers", label: "Newsletter", icon: "subscribers", permission: "inbox:read" },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/settings", label: "Site settings", icon: "settings", permission: "settings:write" },
      { href: "/admin/users", label: "Staff accounts", icon: "users", permission: "users:manage" },
      { href: "/admin/audit", label: "Audit log", icon: "audit", permission: "audit:read" },
    ],
  },
];
