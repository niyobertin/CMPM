import type { FocusArea } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries/en";

type NavKey = keyof Dictionary["nav"];

/** Submenu entry: labelled by a nav key, or by a focus area's title. */
export type NavChild = { href: string; key?: NavKey; focus?: FocusArea };
export type NavItem = { href: string; key: NavKey; children?: NavChild[] };

/**
 * Header links grouped into menus. Projects holds the three project pages of comfortmypeople.org;
 * our four focus-area programmes sit under About Us. Donate is rendered separately as a button.
 */
export const mainNav: NavItem[] = [
  {
    href: "/about",
    key: "about",
    children: [
      { href: "/about", key: "about" },
      { href: "/programmes", key: "work" },
      { href: "/impact", key: "impact" },
      { href: "/testimonials", key: "testimonials" },
    ],
  },
  {
    href: "/evangelism",
    key: "projects",
    children: [
      { href: "/evangelism", key: "evangelism" },
      { href: "/sponsor", key: "sponsorship" },
      { href: "/bertin", key: "bertin" },
    ],
  },
  {
    href: "/news",
    key: "media",
    children: [
      { href: "/news", key: "news" },
      { href: "/events", key: "events" },
      { href: "/gallery", key: "gallery" },
    ],
  },
  {
    href: "/campaigns",
    key: "campaigns",
    children: [
      { href: "/campaigns", key: "campaignsAll" },
      { href: "/campaigns/active", key: "campaignsActive" },
      { href: "/campaigns/upcoming", key: "campaignsUpcoming" },
      { href: "/campaigns/completed", key: "campaignsCompleted" },
      { href: "/campaigns/emergency", key: "campaignsEmergency" },
    ],
  },
  { href: "/contact", key: "contact" },
];

export const footerExplore: NavItem[] = [
  { href: "/", key: "home" },
  { href: "/about", key: "about" },
  { href: "/programmes", key: "work" },
  { href: "/evangelism", key: "projects" },
  { href: "/news", key: "news" },
  { href: "/gallery", key: "gallery" },
];

export const footerInvolved: NavItem[] = [
  { href: "/donate", key: "donate" },
  { href: "/campaigns", key: "campaigns" },
  { href: "/sponsor", key: "sponsor" },
  { href: "/events", key: "events" },
  { href: "/testimonials", key: "testimonials" },
];

export type NavLink = {
  href: string;
  label: string;
  children?: { href: string; label: string }[];
};

/** Suggested next stops on the 404 page. */
export const notFoundLinks: NavItem[] = [
  { href: "/programmes", key: "work" },
  { href: "/sponsor", key: "sponsor" },
  { href: "/campaigns", key: "campaigns" },
  { href: "/news", key: "news" },
  { href: "/contact", key: "contact" },
];

/** Resolves nav items to `{ href, label }` for the current dictionary. */
export function withLabels(items: NavItem[], nav: Dictionary["nav"], focus?: Dictionary["focus"]): NavLink[] {
  return items.map((item) => ({
    href: item.href,
    label: nav[item.key],
    children: item.children?.map((child) => ({ href: child.href, label: childLabel(child, nav, focus) })),
  }));
}

function childLabel(child: NavChild, nav: Dictionary["nav"], focus?: Dictionary["focus"]): string {
  if (child.focus && focus) return focus[child.focus].title;
  return child.key ? nav[child.key] : child.href;
}
