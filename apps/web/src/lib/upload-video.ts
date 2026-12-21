import { videoUploadProblem } from "@cmp/shared/uploads";
import type { LocalizedText } from "@cmp/shared/localized";
import { registerVideo, signVideoUpload, type PickerItem, type VideoSignature } from "@/app/admin/(panel)/media/actions";
import { uploadFailedMessage } from "./prepare-image";

export type VideoResult = { ok: true; item: PickerItem } | { ok: false; message: string };

type Direct = Extract<VideoSignature, { mode: "direct" }>;

/** Sends the file to Cloudinary from the browser, reporting progress; resolves with the stored public id. */
function sendToCloudinary(sign: Direct, file: File, onProgress: (percent: number) => void): Promise<string> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.set("api_key", sign.apiKey);
    form.set("timestamp", String(sign.timestamp));
    form.set("signature", sign.signature);
    form.set("folder", sign.folder);
    form.set("allowed_formats", sign.allowedFormats);
    form.set("file", file);
    const request = new XMLHttpRequest();
    request.open("POST", `https://api.cloudinary.com/v1_1/${sign.cloudName}/video/upload`);
    request.upload.onprogress = (event) => event.lengthComputable && onProgress(Math.round((event.loaded / event.total) * 100));
    request.onerror = () => reject(new Error(uploadFailedMessage));
    request.onload = () => {
      const body = JSON.parse(request.responseText || "{}") as { public_id?: string; error?: { message?: string } };
      if (request.status < 300 && body.public_id) resolve(body.public_id);
      else reject(new Error(body.error?.message ?? uploadFailedMessage));
    };
    request.send(form);
  });
}

/** Through our API (no Cloudinary): the route streams the file on, so there is no 10 MB server-action limit. */
async function sendThroughApi(file: File, alt: LocalizedText): Promise<VideoResult> {
  const form = new FormData();
  form.set("file", file);
  form.set("alt", JSON.stringify(alt));
  const response = await fetch("/admin/api/media/upload", { method: "POST", body: form }).catch(() => null);
  if (!response) return { ok: false, message: uploadFailedMessage };
  const body = (await response.json().catch(() => ({}))) as { error?: string; id?: string; url?: string; alt?: LocalizedText; kind?: "image" | "video"; posterUrl?: string | null };
  if (!response.ok || !body.id || !body.url || !body.alt) return { ok: false, message: body.error ?? uploadFailedMessage };
  return { ok: true, item: { id: body.id, url: body.url, alt: body.alt, kind: body.kind, posterUrl: body.posterUrl } };
}

/** Checks the file, then uploads it the best available way and adds it to the media library. */
export async function uploadVideo(file: File, onProgress: (percent: number) => void): Promise<VideoResult> {
  const problem = videoUploadProblem(file);
  if (problem) return { ok: false, message: problem };
  const alt = { en: file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") } as LocalizedText;
  try {
    const sign = await signVideoUpload();
    if (sign.mode === "server") return await sendThroughApi(file, alt);
    return await registerVideo(await sendToCloudinary(sign, file, onProgress), alt);
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : uploadFailedMessage };
  }
}
