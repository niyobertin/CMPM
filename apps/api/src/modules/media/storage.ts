import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import sharp from "sharp";
import { config } from "../../config";
import { HttpError } from "../../lib/http";

export type StoredImage = { url: string; storageKey: string; width: number; height: number; size: number };

const MAX_WIDTH = 2000;
const useCloudinary = () => Boolean(process.env.CLOUDINARY_URL);
const uploadDir = () => path.resolve(process.cwd(), config.uploadDir);
export const SAFE_FILE_NAME = /^[a-z0-9-]+\.(webp|mp4|webm)$/;
export const contentTypeOf = (name: string) => ({ webp: "image/webp", mp4: "video/mp4", webm: "video/webm" })[name.split(".").pop() as "webp" | "mp4" | "webm"];

/**
 * Stores an uploaded photo. On Cloudinary (CLOUDINARY_URL set) an incoming transformation resizes it
 * and re-encodes it, which drops EXIF/GPS data. Without Cloudinary (development only) sharp does the
 * same and the file is saved on disk.
 */
export async function storeImage(body: Buffer, folder: string): Promise<StoredImage> {
  if (useCloudinary()) return uploadToCloudinary(body, folder).catch(cloudinaryFailed);
  // The server's disk is wiped on every deploy (and isn't writable in the image), so production needs Cloudinary.
  if (config.isProduction) throw storageMissing();
  return saveLocally(body);
}

/** The message staff see when the server has no photo storage. */
export const storageMissing = () =>
  new HttpError(503, "Photo uploads aren't set up on the server yet: CLOUDINARY_URL is missing. Ask your administrator to add it in the API settings.");

function cloudinaryFailed(error: unknown): never {
  console.error("Cloudinary upload failed", error);
  throw new HttpError(502, "The photo service (Cloudinary) refused the upload. Check CLOUDINARY_URL in the API settings, or try again in a moment.");
}

/** Production without Cloudinary can't keep photos: say so loudly at start-up. */
export function warnIfNoImageStorage(): void {
  if (config.isProduction && !useCloudinary()) console.warn("WARNING: CLOUDINARY_URL is not set. Photo uploads will be refused until it is.");
}

function uploadToCloudinary(body: Buffer, folder: string): Promise<StoredImage> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `cmp/${folder}`,
        resource_type: "image",
        transformation: [{ width: MAX_WIDTH, crop: "limit" }, { quality: "auto", fetch_format: "webp" }],
      },
      (error, result?: UploadApiResponse) => {
        if (error || !result) return reject(error ?? new Error("Cloudinary upload failed"));
        resolve({ url: result.secure_url, storageKey: result.public_id, width: result.width, height: result.height, size: result.bytes });
      },
    );
    stream.end(body);
  });
}

async function saveLocally(body: Buffer): Promise<StoredImage> {
  const image = sharp(body).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true }).webp({ quality: 80 });
  const { data, info } = await image.toBuffer({ resolveWithObject: true });
  const name = `${randomUUID()}.webp`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), data);
  return { url: `${config.publicUrl}/media/${name}`, storageKey: `local:${name}`, width: info.width, height: info.height, size: info.size };
}

/** Deletes a stored image or video. Built-in images (no storage key) are never touched. */
export async function removeImage(storageKey: string | null, kind: "image" | "video" = "image"): Promise<void> {
  if (!storageKey) return;
  if (storageKey.startsWith("local:")) {
    const name = storageKey.slice("local:".length);
    if (SAFE_FILE_NAME.test(name)) await unlink(path.join(uploadDir(), name)).catch(() => undefined);
    return;
  }
  if (useCloudinary()) await cloudinary.uploader.destroy(storageKey, { resource_type: kind });
}

export async function readLocalImage(name: string): Promise<Buffer | null> {
  if (!SAFE_FILE_NAME.test(name)) return null;
  return readFile(path.join(uploadDir(), name)).catch(() => null);
}

/** Absolute path of a saved local file (for streaming with Range support), or null for an unsafe name. */
export function localFilePath(name: string): string | null {
  return SAFE_FILE_NAME.test(name) ? path.join(uploadDir(), name) : null;
}

export type StoredVideo = { url: string; storageKey: string; posterUrl: string | null; width: number | null; height: number | null; size: number };

/**
 * Stores an uploaded video as it is (no re-encoding). On Cloudinary it goes up as a video resource; without
 * Cloudinary (development only) it is saved on disk and streamed by the API.
 */
export async function storeVideo(body: Buffer, type: "video/mp4" | "video/webm"): Promise<StoredVideo> {
  if (useCloudinary()) return uploadVideoToCloudinary(body).catch(cloudinaryFailed);
  if (config.isProduction) throw storageMissing();
  const name = `${randomUUID()}.${type === "video/webm" ? "webm" : "mp4"}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), body);
  return { url: `${config.publicUrl}/media/${name}`, storageKey: `local:${name}`, posterUrl: null, width: null, height: null, size: body.length };
}

/** A still frame from the first second of a Cloudinary video, for the thumbnail. */
export const cloudinaryPoster = (url: string): string => url.replace("/video/upload/", "/video/upload/so_0,w_800,c_limit/").replace(/\.[a-z0-9]+$/i, ".jpg");

function uploadVideoToCloudinary(body: Buffer): Promise<StoredVideo> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: "cmp/media", resource_type: "video", allowed_formats: ["mp4", "webm"] }, (error, result?: UploadApiResponse) => {
      if (error || !result) return reject(error ?? new Error("Cloudinary upload failed"));
      resolve({ url: result.secure_url, storageKey: result.public_id, posterUrl: cloudinaryPoster(result.secure_url), width: result.width ?? null, height: result.height ?? null, size: result.bytes });
    });
    stream.end(body);
  });
}

/** Parameters the browser needs to upload a video straight to Cloudinary (it can't pass through the website: Vercel caps requests at 4.5 MB). */
export function signVideoUpload(): { cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string; allowedFormats: string } | null {
  if (!useCloudinary()) return null;
  const { cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret } = cloudinary.config();
  if (!cloudName || !apiKey || !apiSecret) return null;
  const timestamp = Math.round(Date.now() / 1000);
  const params = { allowed_formats: "mp4,webm", folder: "cmp/media", timestamp };
  return { cloudName, apiKey, timestamp, signature: cloudinary.utils.api_sign_request(params, apiSecret), folder: params.folder, allowedFormats: params.allowed_formats };
}

/** Looks up a video the browser uploaded to Cloudinary, so we record what Cloudinary really holds (never what the browser claims). */
export async function inspectCloudinaryVideo(publicId: string): Promise<(StoredVideo & { format: string }) | null> {
  if (!useCloudinary() || !publicId.startsWith("cmp/media/")) return null;
  const result = await cloudinary.api.resource(publicId, { resource_type: "video" }).catch(() => null);
  if (!result) return null;
  return { url: result.secure_url, storageKey: result.public_id, posterUrl: cloudinaryPoster(result.secure_url), width: result.width ?? null, height: result.height ?? null, size: result.bytes, format: String(result.format) };
}
