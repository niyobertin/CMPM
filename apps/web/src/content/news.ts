import { getPublishedEntries, type PublicEntry } from "@/cms/store";
import { paragraphs, pick, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import { getLocale } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { toPhoto } from "./photo";
import type { FocusArea, NewsPost } from "./types";

type NewsData = {
  title: LocalizedText;
  excerpt: LocalizedText;
  body: LocalizedText;
  publishedAt: string;
  focus: FocusArea;
  image: LocalizedPhoto;
  featured: boolean;
};

function toNewsPost({ slug, data }: PublicEntry<NewsData>, locale: Locale): NewsPost {
  return {
    slug,
    title: pick(data.title, locale),
    excerpt: pick(data.excerpt, locale),
    body: paragraphs(pick(data.body, locale)),
    publishedAt: data.publishedAt,
    image: toPhoto(data.image, locale),
    focus: data.focus,
    featured: data.featured,
  };
}

/** Missing dates sort last instead of breaking the build on incomplete CMS data. */
const byNewest = (a: NewsPost, b: NewsPost) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");

export async function getNewsPosts(limit?: number): Promise<NewsPost[]> {
  const [entries, locale] = await Promise.all([getPublishedEntries<NewsData>("news"), getLocale()]);
  return entries.map((entry) => toNewsPost(entry, locale)).sort(byNewest).slice(0, limit);
}

export async function getNewsPost(slug: string): Promise<NewsPost | undefined> {
  return (await getNewsPosts()).find((post) => post.slug === slug);
}

export async function getRelatedPosts(slug: string, limit = 3): Promise<NewsPost[]> {
  return (await getNewsPosts()).filter((post) => post.slug !== slug).slice(0, limit);
}

/** Slugs for static generation (same in every language). */
export async function getNewsSlugs(): Promise<string[]> {
  return (await getPublishedEntries<NewsData>("news")).map((entry) => entry.slug);
}
