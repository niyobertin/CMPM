/** What photo uploads accept. The API enforces these; the dashboard shows them next to every upload button. */
export const imageUpload = {
  /** One photo per upload. */
  filesPerUpload: 1,
  /** Largest photo the API accepts. */
  maxBytes: 10 * 1024 * 1024,
  /**
   * Largest request the website may send on. Vercel refuses any request over 4.5 MB, so the
   * dashboard shrinks photos in the browser until they fit under this, with room for the form around it.
   */
  sendMaxBytes: 4 * 1024 * 1024,
  /** Largest photo picked on the device; bigger ones are refused before shrinking to spare phone memory. */
  maxOriginalBytes: 40 * 1024 * 1024,
  /** Photos are stored at most this wide, so the browser shrinks to it before sending. */
  maxWidth: 2000,
  types: ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"],
  /** For the file picker's `accept` attribute. */
  accept: "image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif",
  formats: "JPG, PNG, WebP, AVIF or HEIC",
  /** Most photos one gallery (a "Photos from the field" list) can hold. */
  maxGalleryPhotos: 40,
} as const;

/** What an event video upload accepts. Longer videos belong on YouTube or Vimeo; paste the link instead. */
export const videoUpload = {
  /** Largest video the API accepts; the website forwards it in one request (see serverActions.bodySizeLimit). */
  maxBytes: 9 * 1024 * 1024,
  types: ["video/mp4", "video/webm"],
  accept: "video/mp4,video/webm",
  formats: "MP4 or WebM",
} as const;

export const videoUploadHint = `${videoUpload.formats} · up to ${Math.round(videoUpload.maxBytes / 1024 / 1024)} MB. For longer videos paste a YouTube or Vimeo link.`;

const megabytes = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

/** "JPG, PNG, WebP, AVIF or HEIC · up to 40 MB, shrunk before upload · one photo at a time" */
export const imageUploadHint = `${imageUpload.formats} · up to ${megabytes(imageUpload.maxOriginalBytes)}, shrunk before upload · one photo at a time`;

/** Why a picked file can't be uploaded, or null when it is fine. Checked in the browser before shrinking. */
export function imageUploadProblem(file: { type: string; size: number }): string | null {
  // Some browsers give HEIC photos no type at all; the API still checks those.
  if (file.type && !(imageUpload.types as readonly string[]).includes(file.type)) return `Upload a ${imageUpload.formats} photo.`;
  if (file.size > imageUpload.maxOriginalBytes) return `This photo is ${megabytes(file.size)}. The limit is ${megabytes(imageUpload.maxOriginalBytes)}.`;
  return null;
}

/** Shown when a photo could not be shrunk enough to send (e.g. a HEIC photo in a browser that can't open HEIC). */
export const imageTooBigToSend = `This photo is too large to send and couldn't be shrunk here. Save it as JPG (or take a smaller photo) and try again; it must be under ${megabytes(imageUpload.sendMaxBytes)}.`;
