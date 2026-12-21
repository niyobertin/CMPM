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

/** Deletes a stored image. Built-in images (no storage key) are never touched. */
export async function removeImage(storageKey: string | null): Promise<void> {
  if (!storageKey) return;
  if (storageKey.startsWith("local:")) {
    const name = storageKey.slice("local:".length);
    if (SAFE_FILE_NAME.test(name)) await unlink(path.join(uploadDir(), name)).catch(() => undefined);
    return;
  }
  if (useCloudinary()) await cloudinary.uploader.destroy(storageKey);
}

export async function readLocalImage(name: string): Promise<Buffer | null> {
  if (!SAFE_FILE_NAME.test(name)) return null;
  return readFile(path.join(uploadDir(), name)).catch(() => null);
}

export type StoredVideo = { url: string };

/** Stores an uploaded video (Cloudinary when configured, local disk in development). */
export async function storeVideo(body: Buffer, extension: "mp4" | "webm", folder: string): Promise<StoredVideo> {
  if (useCloudinary()) return uploadVideoToCloudinary(body, folder).catch(cloudinaryFailed);
  if (config.isProduction) throw storageMissing();
  const name = `${randomUUID()}.${extension}`;
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), body);
  return { url: `${config.publicUrl}/media/${name}` };
}

function uploadVideoToCloudinary(body: Buffer, folder: string): Promise<StoredVideo> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: `cmp/${folder}`, resource_type: "video" }, (error, result?: UploadApiResponse) => {
      if (error || !result) return reject(error ?? new Error("Cloudinary upload failed"));
      resolve({ url: result.secure_url });
    });
    stream.end(body);
  });
}

/** Local file name → content type, for serving development uploads. */
export const localContentType = (name: string): string => (name.endsWith(".mp4") ? "video/mp4" : name.endsWith(".webm") ? "video/webm" : "image/webp");

/** True when the bytes really start like an MP4 ("ftyp" box) or a WebM (EBML header), whatever the file says it is. */
export function videoKind(body: Buffer): "mp4" | "webm" | null {
  if (body.subarray(4, 8).toString("latin1") === "ftyp") return "mp4";
  if (body.length > 4 && body.readUInt32BE(0) === 0x1a45dfa3) return "webm";
  return null;
}
