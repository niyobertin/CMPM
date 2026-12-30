import { campaignFilters, campaignStatus, inCampaignFilter } from "@cmp/shared/campaigns";
import { visibleInRegion, isAudience } from "@cmp/shared/fields";
import type { ContentType } from "@cmp/shared/resources";
import { cacheLife } from "next/cache";
import { getProjectCategories, getPublishedEntries, type PublicEntry } from "@/cms/store";
import { sponsorStories } from "./sponsor-stories";

/** One indexable address, without the language. */
export type SitemapPage = { path: string; lastModified?: string };

const staticPaths = ["", "/about", "/impact", "/gallery", "/testimonials", "/evangelism", "/bertin", "/donate", "/sponsor", "/contact", "/campaigns", "/privacy", "/terms", "/refund-policy"];

/**
 * Every public page worth indexing. Built from the published records, so new content appears by itself.
 * Lists with nothing in them are left out. Runs outside a language or region, so it reads records directly.
 */
export async function getSitemapPages(): Promise<SitemapPage[]> {
  const groups = await Promise.all([projectPages(), itemPages("news", "/news"), itemPages("events", "/events"), itemPages("testimonials", "/testimonials"), campaignPages()]);
  const stories = Object.keys(sponsorStories).map((slug) => `/stories/${slug}`);
  return [...[...staticPaths, ...stories].map((path) => ({ path })), ...groups.flat()];
}

const toPage = (base: string) => (entry: PublicEntry<unknown>) => ({ path: `${base}/${entry.slug}`, lastModified: entry.updatedAt ?? entry.createdAt });

/** A section's list page and each of its items; nothing at all while the section is empty. */
function listWithItems(base: string, entries: PublicEntry<unknown>[]): SitemapPage[] {
  return entries.length ? [{ path: base }, ...entries.map(toPage(base))] : [];
}

async function itemPages(type: ContentType, base: string): Promise<SitemapPage[]> {
  const pages = listWithItems(base, await getPublishedEntries(type));
  // The testimonials list is always linked (it is a static path above).
  return type === "testimonials" ? pages.slice(1) : pages;
}

/** Projects as an international visitor (which includes search engines) sees them, and their categories. */
async function projectPages(): Promise<SitemapPage[]> {
  const [all, categories] = await Promise.all([getPublishedEntries<{ category?: string; audience?: string }>("programmes"), getProjectCategories()]);
  const shown = all.filter(({ data }) => visibleInRegion(isAudience(data.audience) ? data.audience : "both", "international"));
  const used = categories.filter((category) => shown.some(({ data }) => data.category === category.slug));
  return [...listWithItems("/programmes", shown), ...used.map((category) => ({ path: `/programmes/category/${category.slug}` }))];
}

async function campaignPages(): Promise<SitemapPage[]> {
  const [entries, today] = await Promise.all([getPublishedEntries<{ startsOn?: string; endsOn?: string; emergency?: boolean }>("campaigns"), kigaliDate()]);
  const hasItems = (filter: (typeof campaignFilters)[number]) => entries.some(({ data }) => inCampaignFilter(filter, campaignStatus(data, today), Boolean(data.emergency)));
  return campaignFilters.filter((filter) => filter !== "all" && hasItems(filter)).map((filter) => ({ path: `/campaigns/${filter}` }));
}

async function kigaliDate(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali" }).format(new Date());
}
