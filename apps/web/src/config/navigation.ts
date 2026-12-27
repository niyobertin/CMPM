import type { FocusArea } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries/en";

type NavKey = keyof Dictionary["nav"];

/** Submenu entry: labelled by a nav key, or by a focus area's title. */
export type NavChild = { href: string; key?: NavKey; focus?: FocusArea };

/** A project category as the menu needs it (from the dashboard's records, in the visitor's language). */
export type CategoryLink = { slug: string; label: string };

/** Where a category's projects are listed (the existing projects page, filtered). */
export const categoryHref = (slug: string) => `/programmes/category/${slug}`;
export type NavItem = { href: string; key: NavKey; children?: NavChild[] };

/**
 * Header links grouped into menus. Projects lists the project categories kept in the dashboard
 * (filled in by `withLabels`) followed by All Projects. Donate is rendered separately as a button.
 */
export const mainNav: NavItem[] = [
  {
    href: "/about",
    key: "about",
    children: [
      { href: "/about", key: "about" },
      { href: "/about#mission", key: "mission" },
      { href: "/about#vision", key: "vision" },
      { href: "/about#purpose", key: "purpose" },
      { href: "/programmes", key: "work" },
      { href: "/impact", key: "impact" },
      { href: "/testimonials", key: "testimonials" },
    ],
  },
  {
    href: "/programmes",
    key: "projects",
    children: [{ href: "/programmes", key: "projectsAll" }],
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
  { href: "/evangelism", key: "evangelism" },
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
  children?: { href: string; label: string; /** Active only on this exact page, not on pages beneath it. */ exact?: boolean }[];
};

/** The Projects menu is the categories (each opens the projects page filtered to it), then All Projects. */
function withCategories(item: NavItem, nav: Dictionary["nav"], categories: CategoryLink[]): NavLink["children"] {
  const all = item.children?.map((child) => ({ href: child.href, label: childLabel(child, nav), exact: true })) ?? [];
  return [...categories.map((category) => ({ href: categoryHref(category.slug), label: category.label })), ...all];
}

/**
 * Leaves out links to sections that have nothing published yet (`empty` holds their addresses).
 * A menu whose own page is empty points at its first remaining entry, or goes if none is left.
 */
export function withoutEmpty(links: NavLink[], empty: ReadonlySet<string>): NavLink[] {
  const shown = (href: string) => !empty.has(href) && !(empty.has("/programmes") && href.startsWith("/programmes/"));
  return links.flatMap((link) => {
    const children = link.children?.filter((child) => shown(child.href));
    if (shown(link.href)) return [{ ...link, children }];
    // With no projects the whole Projects menu goes, categories and all.
    return children?.length ? [{ ...link, href: children[0].href, children }] : [];
  });
}

/** Suggested next stops on the 404 page. */
export const notFoundLinks: NavItem[] = [
  { href: "/programmes", key: "work" },
  { href: "/sponsor", key: "sponsor" },
  { href: "/campaigns", key: "campaigns" },
  { href: "/news", key: "news" },
  { href: "/contact", key: "contact" },
];

/** Resolves nav items to `{ href, label }` for the current dictionary. */
export function withLabels(items: NavItem[], nav: Dictionary["nav"], focus?: Dictionary["focus"], categories: CategoryLink[] = []): NavLink[] {
  return items.map((item) => ({
    href: item.href,
    label: nav[item.key],
    children: item.key === "projects" ? withCategories(item, nav, categories) : item.children?.map((child) => ({ href: child.href, label: childLabel(child, nav, focus) })),
  }));
}

function childLabel(child: NavChild, nav: Dictionary["nav"], focus?: Dictionary["focus"]): string {
  if (child.focus && focus) return focus[child.focus].title;
  return child.key ? nav[child.key] : child.href;
}
