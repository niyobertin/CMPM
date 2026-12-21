import { isContentType, resources, type ContentType } from "@cmp/shared/resources";
import type { EntryStatus } from "@cmp/shared/enums";
import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import { dataSchema, slugify, slugSchema } from "@cmp/shared/validation";
import { Not } from "typeorm";
import { dataSource } from "../../data-source";
import { ContentEntry } from "../../entities";
import { badRequest, isUuid, notFound, parse } from "../../lib/http";
import { cleanRichFields } from "../../lib/rich-text";
import { assertProjectCategory } from "../categories/categories.service";

const entries = () => dataSource.getRepository(ContentEntry);

export function contentType(value: string): ContentType {
  if (!isContentType(value)) throw notFound("Unknown content type");
  return value;
}

export function entryTitle(type: ContentType, data: Record<string, unknown>): string {
  return primaryText(data[resources[type].titleField] as LocalizedText | undefined) || "Untitled";
}

export async function listEntries(type: ContentType, status?: EntryStatus) {
  return entries().find({ where: { type, ...(status ? { status } : {}) }, order: { sortOrder: "ASC", createdAt: "DESC" } });
}

export async function getEntry(type: ContentType, id: string): Promise<ContentEntry> {
  const entry = await entries().findOneBy(isUuid(id) ? { type, id } : { type, slug: id });
  if (!entry) throw notFound("Entry not found");
  return entry;
}

/** Cleans rich text, then validates the data against the type's field definitions (the same rules as the admin form). */
export function validateData(type: ContentType, data: unknown): Record<string, unknown> {
  const { fields } = resources[type];
  const cleaned = data && typeof data === "object" ? cleanRichFields(fields, data as Record<string, unknown>) : data;
  return parse(dataSchema(fields), cleaned) as Record<string, unknown>;
}

async function resolveSlug(type: ContentType, requested: string | undefined, title: string, exceptId?: string): Promise<string> {
  const result = slugSchema.safeParse(requested?.trim() || slugify(title));
  if (!result.success) throw badRequest("Please fix the highlighted fields.", { slug: result.error.issues[0].message });
  const taken = await entries().existsBy({ type, slug: result.data, ...(exceptId ? { id: Not(exceptId) } : {}) });
  if (taken) throw badRequest("Please fix the highlighted fields.", { slug: "Another entry already uses this address." });
  return result.data;
}

type SaveInput = { slug?: string; status: EntryStatus; data: unknown; userId: string };

export async function createEntry(type: ContentType, input: SaveInput): Promise<ContentEntry> {
  const data = validateData(type, input.data);
  if (type === "programmes") await assertProjectCategory(data.category);
  const slug = await resolveSlug(type, input.slug, entryTitle(type, data));
  const { max, min } = (await entries().createQueryBuilder("e").select("max(e.sort_order)", "max").addSelect("min(e.sort_order)", "min").where("e.type = :type", { type }).getRawOne()) ?? {};
  // Most lists grow at the end; the gallery shows the newest photo first (it can still be moved with the arrows).
  const sortOrder = type === "gallery" ? (min ?? 1) - 1 : (max ?? -1) + 1;
  return entries().save(entries().create({ type, slug, status: input.status, data, updatedBy: input.userId, sortOrder }));
}

export async function updateEntry(type: ContentType, id: string, input: SaveInput): Promise<ContentEntry> {
  const entry = await getEntry(type, id);
  const data = validateData(type, input.data);
  if (type === "programmes") await assertProjectCategory(data.category, entry.data.category);
  entry.slug = await resolveSlug(type, input.slug, entryTitle(type, data), id);
  Object.assign(entry, { status: input.status, data, updatedBy: input.userId });
  return entries().save(entry);
}

/** Swaps an entry with its neighbour in the list order. */
export async function moveEntry(type: ContentType, id: string, direction: "up" | "down"): Promise<void> {
  const list = await listEntries(type);
  const index = list.findIndex((entry) => entry.id === id);
  const target = direction === "up" ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= list.length) return;
  [list[index], list[target]] = [list[target], list[index]];
  await dataSource.transaction(async (manager) => {
    for (const [order, entry] of list.entries()) await manager.update(ContentEntry, entry.id, { sortOrder: order });
  });
}

export async function countByType(): Promise<Record<string, { published: number; draft: number }>> {
  const rows: { type: string; status: EntryStatus; total: string }[] = await entries()
    .createQueryBuilder("e")
    .select(["e.type AS type", "e.status AS status", "count(*) AS total"])
    .groupBy("e.type")
    .addGroupBy("e.status")
    .getRawMany();
  const totals: Record<string, { published: number; draft: number }> = {};
  for (const row of rows) {
    totals[row.type] ??= { published: 0, draft: 0 };
    totals[row.type][row.status] = Number(row.total);
  }
  return totals;
}
