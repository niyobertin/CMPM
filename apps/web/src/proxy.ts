import { NextResponse, type NextRequest } from "next/server";
import { countryCookie, countryFromHeaders, geoCookie, isRegion, regionCookie, resolveRegion, type Region } from "@cmp/shared/region";
import { SESSION_COOKIE_NAME } from "@/auth/cookie";
import { defaultLocale, englishOnly, isLocale, localeCookie, locales, siteLocales, type Locale } from "@/i18n/config";

/**
 * Sends bare paths like `/about` to `/<locale>/about`, signed-out staff to the admin login, and serves each public
 * page from its regional copy (`/<region>/<locale>/…`) so the right organisation name is in the HTML from the first byte.
 * The region never shows in the address bar.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isAdminPath(pathname)) return guardAdmin(request);
  if (startsWithRegion(pathname)) return redirectWithout(request);
  if (hasLocalePrefix(pathname)) return englishOnly ? keepToSiteLocales(request) : serveRegional(request);

  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

/** A visitor-facing path that starts with a region segment (`/rwanda/en/about`) is an internal path: send it to the public one. */
function startsWithRegion(pathname: string): boolean {
  return isRegion(pathname.split("/")[1]);
}

function redirectWithout(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = request.nextUrl.pathname.replace(/^\/[^/]+/, "") || "/";
  // Permanent: these addresses are never public, so search engines should forget them.
  return NextResponse.redirect(url, 308);
}

/** Rewrites to the visitor's regional copy of the page and remembers the detected country for a day. */
function serveRegional(request: NextRequest) {
  const { region, country } = regionOf(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${region}${request.nextUrl.pathname}`;
  const response = NextResponse.rewrite(url);
  if (country) response.cookies.set(geoCookie, country, { maxAge: 60 * 60 * 24, path: "/", sameSite: "lax" });
  return response;
}

/** Picked country, else manual region choice, else cached country, else the hosting platform's country header, else International. */
function regionOf(request: NextRequest): { region: Region; country: string | null } {
  return resolveRegion({
    savedCountry: request.cookies.get(countryCookie)?.value,
    saved: request.cookies.get(regionCookie)?.value,
    cachedCountry: request.cookies.get(geoCookie)?.value,
    headerCountry: countryFromHeaders((name) => request.headers.get(name)),
  });
}

/** While the site is English only, /fr/about (and old shared links) go to /en/about. */
function keepToSiteLocales(request: NextRequest) {
  const [, first, ...rest] = request.nextUrl.pathname.split("/");
  if ((siteLocales as readonly string[]).includes(first)) return serveRegional(request);
  const url = request.nextUrl.clone();
  url.pathname = `/${[defaultLocale, ...rest].join("/")}`.replace(/\/$/, "");
  return NextResponse.redirect(url);
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

const signedOutAdminPaths = ["/admin/login", "/admin/forgot-password", "/admin/reset-password"];

/** Optimistic check only (cookie present). Every admin page and action verifies the session itself. */
function guardAdmin(request: NextRequest) {
  const isPublic = signedOutAdminPaths.includes(request.nextUrl.pathname);
  if (isPublic || request.cookies.has(SESSION_COOKIE_NAME)) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

function hasLocalePrefix(pathname: string): boolean {
  const firstSegment = pathname.split("/")[1] ?? "";
  return isLocale(firstSegment);
}

/** Saved choice first, then the browser's languages, then English. */
function pickLocale(request: NextRequest): Locale {
  if (englishOnly) return defaultLocale;
  const saved = request.cookies.get(localeCookie)?.value;
  if (saved && isLocale(saved)) return saved;
  return fromAcceptLanguage(request.headers.get("accept-language")) ?? defaultLocale;
}

function fromAcceptLanguage(header: string | null): Locale | undefined {
  if (!header) return undefined;
  const tags = header.split(",").map((part) => part.split(";")[0].trim().slice(0, 2).toLowerCase());
  return tags.find((tag): tag is Locale => (locales as readonly string[]).includes(tag));
}

export const config = {
  // Skip Next internals, API routes and any file with an extension (images, icons…).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
