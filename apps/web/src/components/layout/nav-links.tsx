export type NavLink = { href: string; label: string };

/** True when `pathname` (with locale) is inside `href` (without locale). */
export function isActivePath(pathname: string, href: string): boolean {
  const path = pathname.replace(/^\/[^/]+/, "") || "/";
  return href === "/" ? path === "/" : path.startsWith(href);
}
