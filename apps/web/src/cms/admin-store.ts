import "server-only";
import { and, asc, count, desc, eq, ne, sql } from "drizzle-orm";
import { getDb } from "@/db/client";
import { contentEntries, media, settings, type EntryStatus } from "@/db/schema";
import type { LocalizedText } from "./localized";
import type { ContentType } from "./resources";
import { settingsGroups, type SettingsKey, type SettingsMap } from "./settings-defs";

export type AdminEntry = typeof contentEntries.$inferSelect;
export type MediaItem = typeof media.$inferSelect;

// ---------- Content entries ----------

export async function listEntries(type: ContentType): Promise<AdminEntry[]> {
  return getDb()
    .select()
    .from(contentEntries)
    .where(eq(contentEntries.type, type))
    .orderBy(asc(contentEntries.sortOrder), desc(contentEntries.createdAt));
}

export async function getEntry(type: ContentType, id: string): Promise<AdminEntry | undefined> {
  if (!isUuid(id)) return undefined;
  const [entry] = await getDb()
    .select()
    .from(contentEntries)
    .where(and(eq(contentEntries.type, type), eq(contentEntries.id, id)));
  return entry;
}

export async function isSlugTaken(type: ContentType, slug: string, exceptId?: string): Promise<boolean> {
  const conditions = [eq(contentEntries.type, type), eq(contentEntries.slug, slug)];
  if (exceptId) conditions.push(ne(contentEntries.id, exceptId));
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(contentEntries)
    .where(and(...conditions));
  return total > 0;
}

type EntryInput = { slug: string; status: EntryStatus; data: Record<string, unknown>; updatedBy: string };

export async function createEntry(type: ContentType, input: EntryInput): Promise<AdminEntry> {
  const [{ next }] = await getDb()
    .select({ next: sql<number>`coalesce(max(${contentEntries.sortOrder}), -1) + 1` })
    .from(contentEntries)
    .where(eq(contentEntries.type, type));
  const [entry] = await getDb()
    .insert(contentEntries)
    .values({ ...input, type, sortOrder: Number(next) })
    .returning();
  return entry;
}

export async function updateEntry(id: string, input: Partial<EntryInput>): Promise<void> {
  await getDb()
    .update(contentEntries)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(contentEntries.id, id));
}

export async function deleteEntry(id: string): Promise<void> {
  await getDb().delete(contentEntries).where(eq(contentEntries.id, id));
}

/** Swaps an entry with its neighbour in the list order. */
export async function moveEntry(type: ContentType, id: string, direction: "up" | "down"): Promise<void> {
  const entries = await listEntries(type);
  const index = entries.findIndex((entry) => entry.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= entries.length) return;

  const reordered = [...entries];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
  await getDb().transaction(async (tx) => {
    for (const [order, entry] of reordered.entries()) {
      await tx.update(contentEntries).set({ sortOrder: order }).where(eq(contentEntries.id, entry.id));
    }
  });
}

export async function countEntriesByType(): Promise<Record<string, { published: number; draft: number }>> {
  const rows = await getDb()
    .select({ type: contentEntries.type, status: contentEntries.status, total: count() })
    .from(contentEntries)
    .groupBy(contentEntries.type, contentEntries.status);
  const totals: Record<string, { published: number; draft: number }> = {};
  for (const row of rows) {
    totals[row.type] ??= { published: 0, draft: 0 };
    totals[row.type][row.status] = row.total;
  }
  return totals;
}

// ---------- Media library ----------

export async function listMedia(): Promise<MediaItem[]> {
  return getDb().select().from(media).orderBy(desc(media.createdAt), asc(media.url));
}

export async function addMedia(item: { url: string; alt: LocalizedText; contentType: string; size: number; uploadedBy: string }) {
  const [row] = await getDb().insert(media).values(item).returning();
  return row;
}

export async function updateMediaAlt(id: string, alt: LocalizedText): Promise<void> {
  await getDb().update(media).set({ alt }).where(eq(media.id, id));
}

export async function deleteMedia(id: string): Promise<MediaItem | undefined> {
  if (!isUuid(id)) return undefined;
  const [row] = await getDb().delete(media).where(eq(media.id, id)).returning();
  return row;
}

/** Entries whose data mentions `url`, so editors are warned before deleting an image in use. */
export async function countMediaUsage(url: string): Promise<number> {
  const [{ total }] = await getDb()
    .select({ total: count() })
    .from(contentEntries)
    .where(sql`${contentEntries.data}::text like ${"%" + JSON.stringify(url).slice(1, -1) + "%"}`);
  return total;
}

// ---------- Settings ----------

export async function getStoredSettings<K extends SettingsKey>(key: K): Promise<SettingsMap[K]> {
  const [row] = await getDb().select().from(settings).where(eq(settings.key, key));
  return { ...settingsGroups[key].defaults, ...(row?.value ?? {}) } as SettingsMap[K];
}

export async function saveSettings(key: SettingsKey, value: Record<string, unknown>, updatedBy: string): Promise<void> {
  await getDb()
    .insert(settings)
    .values({ key, value, updatedBy })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedBy, updatedAt: new Date() } });
}

// ---------- Helpers ----------

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
