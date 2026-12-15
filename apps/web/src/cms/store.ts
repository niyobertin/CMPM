import "server-only";
import type { ContentType } from "@cmp/shared/resources";
import { seedContent } from "@cmp/shared/seed/index";
import { settingsGroups, type SettingsKey, type SettingsMap } from "@cmp/shared/settings";
import { cacheLife, cacheTag } from "next/cache";
import { api, hasApi } from "@/lib/api";
import { starterCategoryRecords, type PublicProjectCategory } from "@cmp/shared/project-categories";
import { contentTag, projectCategoriesTag, settingsTag } from "./cache-tags";

/** A published entry as the public site sees it. `T` is the type's data shape. */
/** Dates are ISO timestamps; the built-in content (no API) may leave them out. */
export type PublicEntry<T> = { slug: string; sortOrder: number; data: T; createdAt?: string; updatedAt?: string };

/**
 * Published entries of one type, in admin order, from the API.
 * Cached until an editor saves (the admin actions call `updateTag`); without an API the built-in content is served.
 */
export async function getPublishedEntries<T>(type: ContentType): Promise<PublicEntry<T>[]> {
  "use cache";
  cacheTag(contentTag(type));
  cacheLife("days");
  if (!hasApi()) return seedContent[type] as PublicEntry<T>[];
  return api<PublicEntry<T>[]>(`/content/${type}`);
}

/** One settings group (merged over its defaults by the API). */
export async function getSettings<K extends SettingsKey>(key: K): Promise<SettingsMap[K]> {
  return (await getAllSettings())[key];
}

async function getAllSettings(): Promise<SettingsMap> {
  "use cache";
  cacheTag(settingsTag);
  cacheLife("days");
  if (!hasApi()) return Object.fromEntries(Object.entries(settingsGroups).map(([key, group]) => [key, group.defaults])) as SettingsMap;
  return api<SettingsMap>("/settings");
}

/** Active project categories in menu order: the same records the dashboard's project form offers. Cached until staff change them. */
export async function getProjectCategories(): Promise<PublicProjectCategory[]> {
  "use cache";
  cacheTag(projectCategoriesTag);
  cacheLife("days");
  if (!hasApi()) return starterCategoryRecords;
  return api<PublicProjectCategory[]>("/project-categories");
}
