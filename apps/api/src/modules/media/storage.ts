import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import sharp from "sharp";
import { config } from "../../config";

export type StoredImage = { url: string; storageKey: string; width: number; height: number; size: number };

const MAX_WIDTH = 2000;
const useCloudinary = () => Boolean(process.env.CLOUDINARY_URL);
const uploadDir = () => path.resolve(process.cwd(), config.uploadDir);
export const SAFE_FILE_NAME = /^[a-z0-9-]+\.webp$/;

/**
 * Stores an uploaded photo. On Cloudinary (CLOUDINARY_URL set) an incoming transformation resizes it
 * and re-encodes it, which drops EXIF/GPS data. Without Cloudinary (development only) sharp does the
 * same and the file is saved on disk.
 */
export async function storeImage(body: Buffer, folder: string): Promise<StoredImage> {
  return useCloudinary() ? uploadToCloudinary(body, folder) : saveLocally(body);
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
