"use server";

import type { LocalizedText } from "@cmp/shared/localized";
import { readFields } from "@cmp/shared/validation";
import { revalidatePath } from "next/cache";
import { adminApi } from "@/auth/admin-api";
import { ApiError } from "@/lib/api";
import type { MediaItem } from "@/lib/api-types";
import { success, type ActionState } from "../../action-state";
import { fromApi } from "../../from-api";

export type PickerItem = { id: string; url: string; alt: LocalizedText };
export type UploadResult = { ok: true; item: PickerItem } | { ok: false; message: string };

const altField = [{ name: "alt", label: "Description", kind: "localized" as const }];

/** Uploads one photo through the API (Cloudinary: resized, EXIF/GPS removed) into the media library. */
export async function uploadMedia(form: FormData): Promise<UploadResult> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a photo to upload." };
  const body = new FormData();
  body.set("file", file);
  body.set("alt", JSON.stringify(readFields(form, altField).alt));
  try {
    const item = await adminApi<MediaItem>("/media", { method: "POST", body });
    revalidatePath("/admin/media");
    return { ok: true, item: { id: item.id, url: item.url, alt: item.alt } };
  } catch (error) {
    // 4xx explain the file; 502/503 explain a storage problem staff can pass on. A bare 500 stays generic.
    if (error instanceof ApiError && error.status !== 500) return { ok: false, message: error.message };
    console.error("Upload failed", error);
    return { ok: false, message: "We couldn't upload that photo. Try a different file." };
  }
}

export async function updateMediaAction(id: string, _state: ActionState, form: FormData): Promise<ActionState> {
  return fromApi(async () => {
    await adminApi(`/media/${id}`, { method: "PATCH", body: { alt: readFields(form, altField).alt } });
    revalidatePath("/admin/media");
    return success("Saved.");
  });
}

export async function deleteMediaAction(id: string): Promise<void> {
  await adminApi(`/media/${id}`, { method: "DELETE" });
  revalidatePath("/admin/media");
}
