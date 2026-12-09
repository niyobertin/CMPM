/** What photo uploads accept. The API enforces these; the dashboard shows them next to every upload button. */
export const imageUpload = {
  /** One photo per upload. */
  filesPerUpload: 1,
  maxBytes: 10 * 1024 * 1024,
  maxMegabytes: 10,
  types: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"],
  /** For the file picker's `accept` attribute. */
  accept: "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif",
  formats: "JPG, PNG, WebP, AVIF or HEIC",
  /** Most photos one gallery (a "Photos from the field" list) can hold. */
  maxGalleryPhotos: 40,
} as const;

/** "JPG, PNG, WebP, AVIF or HEIC · up to 10 MB · one photo at a time" */
export const imageUploadHint = `${imageUpload.formats} · up to ${imageUpload.maxMegabytes} MB · one photo at a time`;

/** Why a file can't be uploaded, or null when it is fine. Checked in the browser before sending. */
export function imageUploadProblem(file: { type: string; size: number }): string | null {
  // Some browsers give HEIC photos no type at all; the API still checks those.
  if (file.type && !(imageUpload.types as readonly string[]).includes(file.type)) return `Upload a ${imageUpload.formats} photo.`;
  if (file.size > imageUpload.maxBytes) return `This photo is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${imageUpload.maxMegabytes} MB.`;
  return null;
}
