import { getPublishedEntries, getProjectCategories, type PublicEntry } from "@/cms/store";
import { isAudience, visibleInRegion } from "@cmp/shared/fields";
import type { Region } from "@cmp/shared/region";
import { getRegion } from "@/lib/region";
import type { CategoryLink } from "@/config/navigation";
import { pick, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import { getLocale } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { toPhoto } from "./photo";
import { toBodyHtml } from "./rich-text";
import type { FocusArea, Programme } from "./types";

type ProgrammeData = {
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText;
  /** Projects saved before categories existed have none; they appear under All Projects only. */
  category?: string;
  audience?: string;
  focus: FocusArea;
  location: LocalizedText;
  status: Programme["status"];
  image: LocalizedPhoto;
  gallery: LocalizedPhoto[];
};

function toProgramme({ slug, data }: PublicEntry<ProgrammeData>, locale: Locale): Programme {
  return {
    slug,
    category: data.category ?? "",
    audience: isAudience(data.audience) ? data.audience : "both",
    focus: data.focus,
    title: pick(data.title, locale),
    summary: pick(data.summary, locale),
    bodyHtml: toBodyHtml(pick(data.body, locale)),
    image: toPhoto(data.image, locale),
    gallery: (data.gallery ?? []).map((photo) => toPhoto(photo, locale)),
    location: pick(data.location, locale),
    status: data.status,
  };
}

export async function getProgrammes(): Promise<Programme[]> {
  const [entries, locale] = await Promise.all([getPublishedEntries<ProgrammeData>("programmes"), getLocale()]);
  return entries.map((entry) => toProgramme(entry, locale));
}

export async function getProgramme(slug: string): Promise<Programme | undefined> {
  return (await getProgrammes()).find((programme) => programme.slug === slug);
}

export async function getProgrammeSlugs(): Promise<string[]> {
  return (await getPublishedEntries<ProgrammeData>("programmes")).map((entry) => entry.slug);
}

/** Projects a visitor in `region` should see (those for their region, or for both). */
export function inRegion(programmes: Programme[], region: Region): Programme[] {
  return programmes.filter((programme) => visibleInRegion(programme.audience, region));
}

/** The projects listed to the current visitor: only those meant for their region. */
export async function getRegionalProgrammes(): Promise<Programme[]> {
  const [programmes, region] = await Promise.all([getProgrammes(), getRegion()]);
  return inRegion(programmes, region);
}

export type { CategoryLink };

/** Active categories in menu order, labelled in the visitor's language. */
export async function getCategoryLinks(): Promise<CategoryLink[]> {
  const [categories, locale] = await Promise.all([getProjectCategories(), getLocale()]);
  return categories.map((category) => ({ slug: category.slug, label: pick(category.name, locale) }));
}
