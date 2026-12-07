"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { audit } from "@/auth/audit";
import { requirePermission } from "@/auth/guard";
import * as store from "@/cms/admin-store";
import { contentTag } from "@/cms/cache-tags";
import type { LocalizedText } from "@/cms/localized";
import { isContentType, resources, type ContentType } from "@/cms/resources";
import { dataSchema, fieldErrors, readFields, slugify, slugSchema } from "@/cms/validation";
import type { EntryStatus } from "@/db/schema";
import { failure, success, type ActionState } from "../../action-state";

const listPath = (type: ContentType) => `/admin/content/${type}`;

function entryTitle(type: ContentType, data: Record<string, unknown>): string {
  return (data[resources[type].titleField] as LocalizedText | undefined)?.en ?? "Untitled";
}

async function resolveSlug(type: ContentType, form: FormData, title: string, id: string | null) {
  const parsed = slugSchema.safeParse(String(form.get("slug") ?? "").trim() || slugify(title));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (await store.isSlugTaken(type, parsed.data, id ?? undefined)) return { error: "Another entry already uses this address." };
  return { slug: parsed.data };
}

/** Creates or updates an entry from the editor form. Bound to `type` and `id` (null = new). */
export async function saveEntry(type: string, id: string | null, _state: ActionState, form: FormData): Promise<ActionState> {
  const user = await requirePermission("content:write");
  if (!isContentType(type)) return failure("Unknown content type.");

  const parsed = dataSchema(resources[type].fields).safeParse(readFields(form, resources[type].fields));
  if (!parsed.success) return failure("Please fix the highlighted fields.", fieldErrors(parsed.error));

  const data = parsed.data as Record<string, unknown>;
  const title = entryTitle(type, data);
  const slug = await resolveSlug(type, form, title, id);
  if ("error" in slug) return failure("Please fix the highlighted fields.", { slug: slug.error! });

  const status: EntryStatus = form.get("status") === "published" ? "published" : "draft";
  const input = { slug: slug.slug, status, data, updatedBy: user.id };
  const saved = id ? (await store.updateEntry(id, input), id) : (await store.createEntry(type, input)).id;

  await audit({ userId: user.id, action: id ? "update" : "create", entity: type, entityId: saved, summary: `${id ? "Updated" : "Created"} ${resources[type].singular} “${title}” (${status})` });
  updateTag(contentTag(type));
  if (!id) redirect(`${listPath(type)}/${saved}?created=1`);
  return success(status === "published" ? "Saved and published." : "Saved as draft.");
}

export async function deleteEntryAction(type: string, id: string): Promise<void> {
  const user = await requirePermission("content:write");
  if (!isContentType(type)) return;
  const entry = await store.getEntry(type, id);
  if (!entry) redirect(listPath(type));

  await store.deleteEntry(id);
  await audit({ userId: user.id, action: "delete", entity: type, entityId: id, summary: `Deleted ${resources[type].singular} “${entryTitle(type, entry.data)}”` });
  updateTag(contentTag(type));
  redirect(listPath(type));
}

export async function setEntryStatus(type: string, id: string, status: EntryStatus): Promise<void> {
  const user = await requirePermission("content:write");
  if (!isContentType(type)) return;
  const entry = await store.getEntry(type, id);
  if (!entry) return;

  await store.updateEntry(id, { status, updatedBy: user.id });
  await audit({ userId: user.id, action: status === "published" ? "publish" : "unpublish", entity: type, entityId: id, summary: `${status === "published" ? "Published" : "Unpublished"} “${entryTitle(type, entry.data)}”` });
  updateTag(contentTag(type));
}

export async function moveEntryAction(type: string, id: string, direction: "up" | "down"): Promise<void> {
  await requirePermission("content:write");
  if (!isContentType(type)) return;
  await store.moveEntry(type, id, direction);
  updateTag(contentTag(type));
}
