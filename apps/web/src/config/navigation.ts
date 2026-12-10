import type { FocusArea } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries/en";
import type { BreadcrumbLabels } from "@/components/layout/breadcrumbs";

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
  { href: "/sponsor", key: "sponsor" },
  { href: "/events", key: "events" },
  { href: "/testimonials", key: "testimonials" },
];

export type NavLink = {
  href: string;
  label: string;
  children?: { href: string; label: string }[];
};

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

/** URL segment → breadcrumb label. Slugs and codes are not listed, so pages pass their own title instead. */
export function breadcrumbLabels(t: Dictionary): BreadcrumbLabels {
  const { nav, breadcrumb } = t;
  return {
    home: nav.home,
    ariaLabel: breadcrumb.label,
    segments: {
      about: nav.about,
      programmes: nav.work,
      impact: nav.impact,
      testimonials: nav.testimonials,
      evangelism: nav.evangelism,
      bertin: nav.bertin,
      sponsor: nav.sponsorship,
      news: nav.news,
      events: nav.events,
      gallery: nav.gallery,
      contact: nav.contact,
      donate: nav.donate,
      child: breadcrumb.child,
      my: t.portal.title,
      reset: breadcrumb.reset,
      receipt: breadcrumb.receipt,
      "thank-you": breadcrumb.thankYou,
      newsletter: breadcrumb.newsletter,
      unsubscribe: breadcrumb.unsubscribe,
    },
    unlinked: ["child", "receipt", "thank-you", "newsletter"],
  };
}
