import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"];

export type ProcessedImage = { name: string; body: Buffer; contentType: string };

export function checkUpload(file: File): string | null {
  if (!ACCEPTED.includes(file.type)) return "Upload a JPG, PNG, WebP, AVIF or HEIC photo.";
  if (file.size > MAX_UPLOAD_BYTES) return "That photo is larger than 8 MB.";
  return null;
}

/**
 * Re-encodes an upload as WebP, at most 2000 px wide, rotated upright.
 * Re-encoding drops all metadata (EXIF, GPS), which protects beneficiaries' locations,
 * and keeps pages light for visitors on 3G.
 */
export async function processImage(file: File): Promise<ProcessedImage> {
  const input = Buffer.from(await file.arrayBuffer());
  const body = await sharp(input).rotate().resize({ width: 2000, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  return { name: `${randomUUID()}.webp`, body, contentType: "image/webp" };
}
