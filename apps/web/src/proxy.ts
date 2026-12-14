import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/auth/cookie";
import { defaultLocale, englishOnly, isLocale, localeCookie, locales, siteLocales, type Locale } from "@/i18n/config";

/** Sends bare paths like `/about` to `/<locale>/about`, and signed-out staff to the admin login. */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isAdminPath(pathname)) return guardAdmin(request);
  if (hasLocalePrefix(pathname)) return englishOnly ? keepToSiteLocales(request) : NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${pickLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

/** While the site is English only, /fr/about (and old shared links) go to /en/about. */
function keepToSiteLocales(request: NextRequest) {
  const [, first, ...rest] = request.nextUrl.pathname.split("/");
  if ((siteLocales as readonly string[]).includes(first)) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = `/${[defaultLocale, ...rest].join("/")}`.replace(/\/$/, "");
  return NextResponse.redirect(url);
}

function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** Optimistic check only (cookie present). Every admin page and action verifies the session itself. */
function guardAdmin(request: NextRequest) {
  const isLogin = request.nextUrl.pathname === "/admin/login";
  if (isLogin || request.cookies.has(SESSION_COOKIE_NAME)) return NextResponse.next();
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
