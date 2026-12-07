import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";

/**
 * Where uploaded images live: Vercel Blob when `BLOB_READ_WRITE_TOKEN` is set,
 * otherwise `UPLOAD_DIR` on the server's disk (served by /media/[file]).
 */
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const uploadDir = () => path.resolve(process.cwd(), process.env.UPLOAD_DIR || ".uploads");

export const LOCAL_PREFIX = "/media/";
export const SAFE_FILE_NAME = /^[a-z0-9-]+\.(webp|png|jpg|svg)$/;

export async function storeFile(name: string, body: Buffer, contentType: string): Promise<string> {
  if (blobEnabled()) {
    const blob = await put(`uploads/${name}`, body, { access: "public", contentType });
    return blob.url;
  }
  await mkdir(uploadDir(), { recursive: true });
  await writeFile(path.join(uploadDir(), name), body);
  return `${LOCAL_PREFIX}${name}`;
}

/** Deletes an uploaded file. Built-in images under /images are never touched. */
export async function removeFile(url: string): Promise<void> {
  if (url.startsWith(LOCAL_PREFIX)) {
    const name = url.slice(LOCAL_PREFIX.length);
    if (SAFE_FILE_NAME.test(name)) await unlink(path.join(uploadDir(), name)).catch(() => undefined);
    return;
  }
  if (blobEnabled() && url.includes(".blob.vercel-storage.com/")) await del(url);
}

export async function readLocalFile(name: string): Promise<Buffer | null> {
  if (!SAFE_FILE_NAME.test(name)) return null;
  return readFile(path.join(uploadDir(), name)).catch(() => null);
}
