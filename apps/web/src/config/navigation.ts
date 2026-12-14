import type { Dictionary } from "@/i18n/dictionaries/en";

type NavKey = keyof Dictionary["nav"];

export type NavItem = { href: string; key: NavKey };

/** A header dropdown: its label and the pages under it. */
export type NavGroup = { key: NavKey; items: NavItem[] };
export type NavEntry = NavItem | NavGroup;

/** Header links, grouped so the bar stays short (Donate is rendered separately as a button). */
export const mainNav: NavEntry[] = [
  { key: "aboutGroup", items: [{ href: "/about", key: "about" }, { href: "/impact", key: "impact" }, { href: "/testimonials", key: "testimonials" }] },
  { key: "work", items: [{ href: "/programmes", key: "projects" }, { href: "/campaigns", key: "campaigns" }, { href: "/gallery", key: "gallery" }] },
  { href: "/sponsor", key: "sponsor" },
  { key: "newsEvents", items: [{ href: "/news", key: "news" }, { href: "/events", key: "events" }] },
  { href: "/contact", key: "contact" },
];

export const footerExplore: NavItem[] = [
  { href: "/", key: "home" },
  { href: "/about", key: "about" },
  { href: "/programmes", key: "work" },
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

export type NavLink = { href: string; label: string };
export type NavMenu = { label: string; items: NavLink[] };

/** Resolves header entries to links and dropdown menus for the current dictionary. */
export function resolveNav(entries: NavEntry[], nav: Dictionary["nav"]): (NavLink | NavMenu)[] {
  return entries.map((entry) => ("items" in entry ? { label: nav[entry.key], items: withLabels(entry.items, nav) } : { href: entry.href, label: nav[entry.key] }));
}

export const isMenu = (entry: NavLink | NavMenu): entry is NavMenu => "items" in entry;

/** Resolves nav items to `{ href, label }` for the current dictionary. */
export function withLabels(items: NavItem[], nav: Dictionary["nav"]) {
  return items.map((item) => ({ href: item.href, label: nav[item.key] }));
}
