import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb, hasDatabase } from "@/db/client";
import { contentEntries, settings } from "@/db/schema";
import { contentTag, settingsTag } from "./cache-tags";
import type { ContentType } from "./resources";
import { seedContent } from "./seed";
import { settingsGroups, type SettingsKey, type SettingsMap } from "./settings-defs";

/** A published entry as the public site sees it. `T` is the type's data shape. */
export type PublicEntry<T> = { slug: string; sortOrder: number; data: T };

/**
 * Published entries of one type, in admin order.
 * Cached until an editor saves (see `updateTag` in the admin actions); falls back to the built-in content without a database.
 */
export async function getPublishedEntries<T>(type: ContentType): Promise<PublicEntry<T>[]> {
  "use cache";
  cacheTag(contentTag(type));
  cacheLife("days");
  if (!hasDatabase()) return seedContent[type] as PublicEntry<T>[];

  const rows = await getDb()
    .select({ slug: contentEntries.slug, sortOrder: contentEntries.sortOrder, data: contentEntries.data })
    .from(contentEntries)
    .where(and(eq(contentEntries.type, type), eq(contentEntries.status, "published")))
    .orderBy(asc(contentEntries.sortOrder), asc(contentEntries.createdAt));
  return rows as PublicEntry<T>[];
}

/** One settings group merged over its defaults, so new fields always have a value. */
export async function getSettings<K extends SettingsKey>(key: K): Promise<SettingsMap[K]> {
  const all = await getAllSettings();
  return all[key];
}

async function getAllSettings(): Promise<SettingsMap> {
  "use cache";
  cacheTag(settingsTag);
  cacheLife("days");
  const stored = hasDatabase() ? await readStoredSettings() : {};
  return {
    impact: { ...settingsGroups.impact.defaults, ...stored.impact },
    contact: { ...settingsGroups.contact.defaults, ...stored.contact },
    social: { ...settingsGroups.social.defaults, ...stored.social },
    giving: { ...settingsGroups.giving.defaults, ...stored.giving },
  };
}

async function readStoredSettings(): Promise<Partial<Record<SettingsKey, Record<string, unknown>>>> {
  const keys = Object.keys(settingsGroups) as SettingsKey[];
  const rows = await getDb().select().from(settings).where(inArray(settings.key, keys));
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}
