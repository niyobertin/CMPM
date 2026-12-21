import { cacheLife } from "next/cache";
import { getPublishedEntries, type PublicEntry } from "@/cms/store";
import { pick, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import { getLocale } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import { toPhoto } from "./photo";
import { toBodyHtml } from "./rich-text";
import type { EventItem } from "./types";

type EventData = {
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText;
  startsAt: string;
  time: string;
  location: LocalizedText;
  image: LocalizedPhoto;
  video?: string;
};

function toEvent({ slug, data }: PublicEntry<EventData>, locale: Locale, today: string): EventItem {
  return {
    slug,
    title: pick(data.title, locale),
    summary: pick(data.summary, locale),
    bodyHtml: toBodyHtml(pick(data.body, locale)),
    startsAt: data.startsAt,
    time: data.time,
    location: pick(data.location, locale),
    image: toPhoto(data.image, locale),
    video: data.video || undefined,
    isUpcoming: data.startsAt >= today,
  };
}

/** Today's date in Kigali, cached hourly so pages stay static. */
async function kigaliToday(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali" }).format(new Date());
}

const bySoonest = (a: EventItem, b: EventItem) => a.startsAt.localeCompare(b.startsAt);

export async function getEvents(): Promise<EventItem[]> {
  const [entries, locale, today] = await Promise.all([getPublishedEntries<EventData>("events"), getLocale(), kigaliToday()]);
  return entries.map((entry) => toEvent(entry, locale, today)).sort(bySoonest);
}

export async function getUpcomingEvents(limit?: number): Promise<EventItem[]> {
  return (await getEvents()).filter((event) => event.isUpcoming).slice(0, limit);
}

export async function getPastEvents(limit?: number): Promise<EventItem[]> {
  return (await getEvents())
    .filter((event) => !event.isUpcoming)
    .reverse()
    .slice(0, limit);
}

export async function getEvent(slug: string): Promise<EventItem | undefined> {
  return (await getEvents()).find((event) => event.slug === slug);
}

export async function getEventSlugs(): Promise<string[]> {
  return (await getPublishedEntries<EventData>("events")).map((entry) => entry.slug);
}
