"use server";

import { resources, isContentType, type ContentType } from "@cmp/shared/resources";
import type { EntryStatus } from "@cmp/shared/enums";
import { readFields } from "@cmp/shared/validation";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "@/auth/admin-api";
import { contentTag } from "@/cms/cache-tags";
import type { AdminEntry } from "@/lib/api-types";
import { failure, success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

const listPath = (type: ContentType) => `/admin/content/${type}`;

/** Creates or updates an entry from the editor form. Bound to `type` and `id` (null = new). The API validates. */
export async function saveEntry(type: string, id: string | null, _state: ActionState, form: FormData): Promise<ActionState> {
  if (!isContentType(type)) return failure("Unknown content type.");
  // Named with "_" because a content field may itself be called "status" (programmes have one).
  const status: EntryStatus = form.get("_entryStatus") === "published" ? "published" : "draft";
  const body = { slug: String(form.get("slug") ?? ""), status, data: readFields(form, resources[type].fields) };

  let created: AdminEntry | undefined;
  let renamed: AdminEntry | undefined;
  const result = await fromApi(async () => {
    if (id) {
      const before = await adminApi<AdminEntry>(`/content/${type}/${id}`);
      const saved = await adminApi<AdminEntry>(`/content/${type}/${id}`, { method: "PUT", body });
      if (saved.slug !== before.slug) renamed = saved;
    } else created = await adminApi<AdminEntry>(`/content/${type}`, { method: "POST", body });
    return success(status === "published" ? "Saved and published." : "Saved as draft.");
  });
  if (!result.ok) return result;

  updateTag(contentTag(type));
  // From a modal the list refreshes in place; from the full page we open the new entry.
  if (created && form.get("_modal") !== "1") redirect(`${listPath(type)}/${created.slug}?created=1`);
  // The address bar shows the slug, so a renamed entry moves to its new address.
  if (renamed && form.get("_modal") !== "1") redirect(`${listPath(type)}/${renamed.slug}`);
  return result;
}

export async function deleteEntryAction(type: string, id: string): Promise<void> {
  if (!isContentType(type)) return;
  await adminApi(`/content/${type}/${id}`, { method: "DELETE" });
  updateTag(contentTag(type));
  redirect(listPath(type));
}

export async function setEntryStatus(type: string, id: string, status: EntryStatus): Promise<void> {
  if (!isContentType(type)) return;
  await adminApi(`/content/${type}/${id}/status`, { method: "PATCH", body: { status } });
  updateTag(contentTag(type));
}

export async function moveEntryAction(type: string, id: string, direction: "up" | "down"): Promise<void> {
  if (!isContentType(type)) return;
  await adminApi(`/content/${type}/${id}/move`, { method: "POST", body: { direction } });
  updateTag(contentTag(type));
}
