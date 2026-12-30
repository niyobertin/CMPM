import type { Metadata } from "next";
import { defaultLocale, intlLocales, siteLocales, type Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/dictionaries";
import { getBrand } from "@/lib/region";

/** Shared when a page has no photo of its own. */
export const defaultShareImage = "/images/ministry/img_2412.jpg";

export type PageSeo = {
  /** Address without the language, e.g. "/about" ("" for the home page). */
  path: string;
  title: string;
  description: string;
  image?: string;
  /** Set on articles; switches Open Graph to "article" with its dates. */
  article?: { publishedTime?: string; modifiedTime?: string };
  /** Use the title as written, without the "· organisation" ending. */
  absoluteTitle?: boolean;
};

/** Title, description, canonical address, language versions, Open Graph and X card for one public page. */
export async function pageMetadata(page: PageSeo): Promise<Metadata> {
  const [locale, brand] = await Promise.all([getLocale(), getBrand()]);
  const title = page.absoluteTitle ? { absolute: page.title } : page.title;
  const description = summarize(page.description);
  const images = [{ url: page.image || defaultShareImage, alt: page.title }];
  const url = `/${locale}${page.path}`;
  const openGraph = { title: page.title, description, url, images, siteName: brand.name, locale: ogLocale(locale) };
  return {
    title,
    description,
    alternates: { canonical: url, languages: languageAlternates(page.path) },
    openGraph: page.article ? { ...openGraph, ...page.article, type: "article" } : { ...openGraph, type: "website" },
    twitter: { card: "summary_large_image", title: page.title, description, images },
  };
}

/** The same page in every language visitors can reach, plus the default for everyone else. */
export function languageAlternates(path: string): Record<string, string> {
  const entries = siteLocales.map((locale) => [locale, `/${locale}${path}`]);
  return Object.fromEntries([...entries, ["x-default", `/${defaultLocale}${path}`]]);
}

/** One line, cut at a word so search results don't end mid-word. */
export function summarize(text: string, limit = 160): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= limit) return line;
  const cut = line.slice(0, limit - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.]+$/, "")}…`;
}

const ogLocale = (locale: Locale) => intlLocales[locale].replace("-", "_");
