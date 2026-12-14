import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { getEventSlugs } from "@/content/events";
import { getNewsSlugs } from "@/content/news";
import { getProgrammeSlugs } from "@/content/programmes";
import { siteLocales } from "@/i18n/config";

const staticPaths = ["", "/about", "/programmes", "/impact", "/events", "/news", "/gallery", "/testimonials", "/evangelism", "/bertin", "/donate", "/sponsor", "/contact", "/privacy", "/terms", "/refund-policy"];

/** Every public page in all four languages, each listing its translations. */
function entry(path: string): MetadataRoute.Sitemap[number] {
  const url = (locale: string) => `${siteConfig.url}/${locale}${path}`;
  return {
    url: url("en"),
    alternates: { languages: Object.fromEntries(siteLocales.map((locale) => [locale, url(locale)])) },
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [news, events, programmes] = await Promise.all([getNewsSlugs(), getEventSlugs(), getProgrammeSlugs()]);
  return [
    ...staticPaths,
    ...news.map((slug) => `/news/${slug}`),
    ...events.map((slug) => `/events/${slug}`),
    ...programmes.map((slug) => `/programmes/${slug}`),
  ].map(entry);
}
