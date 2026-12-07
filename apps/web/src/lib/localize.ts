/** Prefixes an internal path with the locale: ("fr", "/news") → "/fr/news". */
export function localizeHref(locale: string, href: string): string {
  if (!href.startsWith("/")) return href; // external, mailto:, #anchor
  return href === "/" ? `/${locale}` : `/${locale}${href}`;
}

/** Swaps the locale segment of a localized path: ("/fr/news", "rw") → "/rw/news". */
export function switchLocaleInPath(pathname: string, locale: string): string {
  const segments = pathname.split("/");
  segments[1] = locale;
  return segments.join("/") || `/${locale}`;
}
