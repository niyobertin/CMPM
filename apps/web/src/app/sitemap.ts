import type { MetadataRoute } from "next";
import { siteIsIndexable } from "@/config/indexing";
import { siteConfig } from "@/config/site";
import { getSitemapPages, type SitemapPage } from "@/content/sitemap";
import { siteLocales } from "@/i18n/config";
import { languageAlternates } from "@/lib/metadata";

const absolute = (path: string) => `${siteConfig.url}${path}`;

/** One entry per language of a page, each listing all its translations (the same set as the page's own tags). */
function entries({ path, lastModified }: SitemapPage): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(Object.entries(languageAlternates(path)).map(([language, url]) => [language, absolute(url)]));
  return siteLocales.map((locale) => ({ url: absolute(`/${locale}${path}`), lastModified, alternates: { languages } }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return siteIsIndexable ? (await getSitemapPages()).flatMap(entries) : [];
}
