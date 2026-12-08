import { getPublishedEntries, type PublicEntry } from "@/cms/store";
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
  focus: FocusArea;
  location: LocalizedText;
  status: Programme["status"];
  image: LocalizedPhoto;
  gallery: LocalizedPhoto[];
};

function toProgramme({ slug, data }: PublicEntry<ProgrammeData>, locale: Locale): Programme {
  return {
    slug,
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

export async function getProgrammeByFocus(focus: FocusArea): Promise<Programme | undefined> {
  return (await getProgrammes()).find((programme) => programme.focus === focus);
}

export async function getProgrammeSlugs(): Promise<string[]> {
  return (await getPublishedEntries<ProgrammeData>("programmes")).map((entry) => entry.slug);
}
