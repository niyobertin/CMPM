import type { Dictionary } from "@/i18n/dictionaries/en";

type NavKey = keyof Dictionary["nav"];

export type NavItem = { href: string; key: NavKey };

/** Header links (Donate is rendered separately as a button). */
export const mainNav: NavItem[] = [
  { href: "/about", key: "about" },
  { href: "/programmes", key: "work" },
  { href: "/sponsor", key: "sponsor" },
  { href: "/impact", key: "impact" },
  { href: "/events", key: "events" },
  { href: "/news", key: "news" },
  { href: "/gallery", key: "gallery" },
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

/** Suggested next stops on the 404 page. */
export const notFoundLinks: NavItem[] = [
  { href: "/programmes", key: "work" },
  { href: "/sponsor", key: "sponsor" },
  { href: "/campaigns", key: "campaigns" },
  { href: "/news", key: "news" },
  { href: "/contact", key: "contact" },
];

/** Resolves nav items to `{ href, label }` for the current dictionary. */
export function withLabels(items: NavItem[], nav: Dictionary["nav"]) {
  return items.map((item) => ({ href: item.href, label: nav[item.key] }));
}
