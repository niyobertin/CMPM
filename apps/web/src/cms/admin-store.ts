import type { Paged } from "@/lib/list-pages";
import "server-only";
import type { ProjectCategory } from "@cmp/shared/project-categories";
import type { ContentType } from "@cmp/shared/resources";
import type { SettingsMap } from "@cmp/shared/settings";
import { adminApi } from "@/auth/admin-api";
import { api } from "@/lib/api";
import type { AdminEntry, DashboardSummary, MediaItem } from "@/lib/api-types";

export type { AdminEntry, MediaItem };

/** A category as staff see it, with how many projects are filed under it. */
export type AdminCategory = ProjectCategory & { projects: number };

/** Every project category (active or not) in menu order. */
export function listCategoryPage(pages: string): Promise<{ all: AdminCategory[]; pages: { all: Paged<AdminCategory> } }> {
  return adminApi(`/project-categories${pages}`);
}

export function listCategories(): Promise<AdminCategory[]> {
  return adminApi("/project-categories");
}

export function listEntries(type: ContentType): Promise<AdminEntry[]> {
  return adminApi(`/content/${type}`);
}

/** `idOrSlug` is the entry's slug (as in the address bar) or its id. */
export async function getEntry(type: ContentType, idOrSlug: string): Promise<AdminEntry | undefined> {
  return adminApi<AdminEntry>(`/content/${type}/${encodeURIComponent(idOrSlug)}`).catch(() => undefined);
}

export function getDashboard(): Promise<DashboardSummary> {
  return adminApi("/dashboard");
}

export function listMedia(withUsage = false): Promise<MediaItem[]> {
  return adminApi(`/media${withUsage ? "?usage=1" : ""}`);
}

/** Settings as staff edit them (same values the public site uses). */
export function getAllSettings(): Promise<SettingsMap> {
  return api("/settings");
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
