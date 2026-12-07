"use server";

import { revalidatePath } from "next/cache";
import { audit } from "@/auth/audit";
import { requirePermission } from "@/auth/guard";
import * as store from "@/cms/admin-store";
import { checkUpload, processImage } from "@/cms/images";
import { removeFile, storeFile } from "@/cms/storage";
import { localizedSchema, readFields } from "@/cms/validation";
import type { LocalizedText } from "@/cms/localized";

export type PickerItem = { id: string; url: string; alt: LocalizedText };
export type UploadResult = { ok: true; item: PickerItem } | { ok: false; message: string };

const altField = [{ name: "alt", label: "Description", kind: "localized" as const }];

/** Uploads one photo (EXIF stripped, resized to WebP) and adds it to the media library. */
export async function uploadMedia(form: FormData): Promise<UploadResult> {
  const user = await requirePermission("media:write");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a photo to upload." };
  const problem = checkUpload(file);
  if (problem) return { ok: false, message: problem };

  const alt = localizedSchema(false).parse(readFields(form, altField).alt) as LocalizedText;
  alt.en ||= file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  try {
    const image = await processImage(file);
    const url = await storeFile(image.name, image.body, image.contentType);
    const item = await store.addMedia({ url, alt, contentType: image.contentType, size: image.body.length, uploadedBy: user.id });
    await audit({ userId: user.id, action: "upload", entity: "media", entityId: item.id, summary: `Uploaded “${alt.en}”` });
    revalidatePath("/admin/media");
    return { ok: true, item: { id: item.id, url: item.url, alt: item.alt } };
  } catch (error) {
    console.error("Upload failed", error);
    return { ok: false, message: "We couldn't process that photo. Try a different file." };
  }
}

export async function updateMediaAction(id: string, form: FormData): Promise<void> {
  await requirePermission("media:write");
  const alt = localizedSchema(true).safeParse(readFields(form, altField).alt);
  if (!alt.success || !store.isUuid(id)) return;
  await store.updateMediaAlt(id, alt.data as LocalizedText);
  revalidatePath("/admin/media");
}

export async function deleteMediaAction(id: string): Promise<void> {
  const user = await requirePermission("media:write");
  const item = await store.deleteMedia(id);
  if (!item) return;
  await removeFile(item.url);
  await audit({ userId: user.id, action: "delete", entity: "media", entityId: id, summary: `Deleted image “${item.alt.en}”` });
  revalidatePath("/admin/media");
}
