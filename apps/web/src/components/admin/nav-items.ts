import type { Permission } from "@cmp/shared/permissions";

export type NavIcon =
  | "dashboard" | "news" | "events" | "programmes" | "categories" | "campaigns" | "testimonials" | "team" | "gallery" | "partners"
  | "media" | "texts" | "letters" | "sponsors" | "sponsorships" | "donations" | "students" | "gifts" | "reports" | "reconciliation"
  | "messages" | "notifications" | "subscribers" | "settings" | "users" | "audit" | "account";

export type NavLeaf = { href: string; label: string; icon: NavIcon; permission: Permission };
export type NavParent = { label: string; icon: NavIcon; children: NavLeaf[] };
export type NavItem = NavLeaf | NavParent;
export type NavGroup = { label: string; items: NavItem[] };

export const isNavParent = (item: NavItem): item is NavParent => "children" in item;

export const adminNav: NavGroup[] = [
  { label: "", items: [{ href: "/admin", label: "Dashboard", icon: "dashboard", permission: "content:read" }] },
  {
    label: "Content",
    items: [
      {
        label: "News & events",
        icon: "news",
        children: [
          { href: "/admin/content/news", label: "News", icon: "news", permission: "content:read" },
          { href: "/admin/content/events", label: "Events", icon: "events", permission: "content:read" },
        ],
      },
      {
        label: "Projects",
        icon: "programmes",
        children: [
          { href: "/admin/content/programmes", label: "All projects", icon: "programmes", permission: "content:read" },
          { href: "/admin/categories", label: "Categories", icon: "categories", permission: "content:read" },
        ],
      },
      { href: "/admin/content/campaigns", label: "Campaigns", icon: "campaigns", permission: "content:read" },
      {
        label: "Organization",
        icon: "team",
        children: [
          { href: "/admin/content/team", label: "Team", icon: "team", permission: "content:read" },
          { href: "/admin/content/partners", label: "Partners", icon: "partners", permission: "content:read" },
          { href: "/admin/content/testimonials", label: "Testimonials", icon: "testimonials", permission: "content:read" },
        ],
      },
      {
        label: "Media",
        icon: "gallery",
        children: [
          { href: "/admin/content/gallery", label: "Gallery", icon: "gallery", permission: "content:read" },
          { href: "/admin/media", label: "Media library", icon: "media", permission: "content:read" },
        ],
      },
      {
        label: "Pages",
        icon: "texts",
        children: [{ href: "/admin/texts", label: "Page texts", icon: "texts", permission: "content:read" }],
      },
    ],
  },
  {
    label: "Sponsorship",
    items: [
      { href: "/admin/students", label: "Children", icon: "students", permission: "sponsorship:read" },
      { href: "/admin/sponsors", label: "Sponsors", icon: "sponsors", permission: "sponsorship:read" },
      { href: "/admin/sponsorships", label: "Sponsorships", icon: "sponsorships", permission: "sponsorship:read" },
      { href: "/admin/letters", label: "Letters", icon: "letters", permission: "sponsorship:read" },
    ],
  },
  {
    label: "Giving",
    items: [
      { href: "/admin/donations", label: "Donations", icon: "donations", permission: "donations:read" },
      { href: "/admin/gifts", label: "In-kind gifts", icon: "gifts", permission: "donations:read" },
      {
        label: "Reports",
        icon: "reports",
        children: [
          { href: "/admin/reports", label: "Summary", icon: "reports", permission: "donations:read" },
          { href: "/admin/reports/donations", label: "Donations", icon: "reports", permission: "donations:read" },
          { href: "/admin/reports/children", label: "Children", icon: "reports", permission: "donations:read" },
          { href: "/admin/reports/campaigns", label: "Campaigns & in-kind", icon: "reports", permission: "donations:read" },
        ],
      },
    ],
  },
  {
    label: "Communication",
    items: [
      {
        label: "Inbox",
        icon: "messages",
        children: [
          { href: "/admin/messages", label: "Messages", icon: "messages", permission: "inbox:read" },
          { href: "/admin/subscribers", label: "Newsletter", icon: "subscribers", permission: "inbox:read" },
        ],
      },
      { href: "/admin/notifications", label: "Notifications", icon: "notifications", permission: "content:read" },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/admin/settings", label: "Settings", icon: "settings", permission: "settings:write" },
      { href: "/admin/users", label: "Staff", icon: "users", permission: "users:manage" },
      { href: "/admin/audit", label: "Audit log", icon: "audit", permission: "audit:read" },
    ],
  },
];

/** Every leaf item in menu order (used for breadcrumbs from the current address). */
export function navLeaves(): NavLeaf[] {
  return adminNav.flatMap((group) => group.items.flatMap((item) => (isNavParent(item) ? item.children : [item])));
}
