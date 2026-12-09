import type { Dictionary } from "@/i18n/dictionaries/en";

type NavKey = keyof Dictionary["nav"];

export type NavItem = { href: string; key: NavKey };

/** Icon names the header maps to lucide icons (components cannot cross the server/client boundary). */
export type NavIcon = "info" | "mail" | "home" | "chart" | "news" | "calendar" | "image" | "student";

type MenuKey = keyof Dictionary["navMenu"]["descriptions"];
type GroupKey = keyof Dictionary["navMenu"]["groups"];
type MenuItem = { href: string; key: MenuKey; icon: NavIcon };

/** Header: dropdown groups plus direct links (Donate is rendered separately as a button). */
const headerNav: ({ group: GroupKey; items: MenuItem[] } | (NavItem & { icon: NavIcon }))[] = [
  {
    group: "about",
    items: [
      { href: "/about", key: "about", icon: "info" },
      { href: "/contact", key: "contact", icon: "mail" },
    ],
  },
  {
    group: "work",
    items: [
      { href: "/programmes", key: "programmes", icon: "home" },
      { href: "/impact", key: "impact", icon: "chart" },
    ],
  },
  {
    group: "updates",
    items: [
      { href: "/news", key: "news", icon: "news" },
      { href: "/events", key: "events", icon: "calendar" },
      { href: "/gallery", key: "gallery", icon: "image" },
    ],
  },
  { href: "/sponsor", key: "sponsor", icon: "student" },
];

export type HeaderMenuLink = { href: string; label: string; description: string; icon: NavIcon };
export type HeaderNavEntry =
  | { kind: "group"; id: string; label: string; items: HeaderMenuLink[] }
  | { kind: "link"; href: string; label: string; icon: NavIcon };

/** Resolves the header navigation to plain, serialisable labels for the current dictionary. */
export function getHeaderNav(t: Pick<Dictionary, "nav" | "navMenu">): HeaderNavEntry[] {
  return headerNav.map((entry) => {
    if (!("group" in entry)) return { kind: "link", href: entry.href, label: t.nav[entry.key], icon: entry.icon };
    const items = entry.items.map((item) => ({
      href: item.href,
      label: t.nav[item.key],
      description: t.navMenu.descriptions[item.key],
      icon: item.icon,
    }));
    return { kind: "group", id: entry.group, label: t.navMenu.groups[entry.group], items };
  });
}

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
