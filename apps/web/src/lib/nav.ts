/** True when `pathname` (with locale) is inside `href` (without locale). */
export function isActivePath(pathname: string, href: string, exact = false): boolean {
  // A link to a section of a page (/about#vision) isn't "the current page" on its own.
  if (href.includes("#")) return false;
  const path = pathname.replace(/^\/[^/]+/, "") || "/";
  return href === "/" || exact ? path === href : path.startsWith(href);
}
