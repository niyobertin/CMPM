import { imageTooBigToSend, imageUpload, imageUploadProblem } from "@cmp/shared/uploads";

export type PreparedImage = { file: File } | { error: string };

const QUALITIES = [0.85, 0.75, 0.6];

/** Opens the photo upright; null when this browser can't read the format (HEIC outside Safari). */
async function decode(file: File): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Draws the photo at most `maxWidth` wide and encodes it, lowering quality until it fits. */
async function shrink(bitmap: ImageBitmap, name: string): Promise<File | null> {
  const scale = Math.min(1, imageUpload.maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of QUALITIES) {
    const blob = (await toBlob(canvas, "image/webp", quality)) ?? (await toBlob(canvas, "image/jpeg", quality));
    // Browsers without WebP encoding hand back PNG; JPEG keeps those small.
    const small = blob?.type === "image/png" ? await toBlob(canvas, "image/jpeg", quality) : blob;
    if (small && small.size <= imageUpload.sendMaxBytes) return new File([small], name.replace(/\.[^.]+$/, "") + (small.type === "image/webp" ? ".webp" : ".jpg"), { type: small.type });
  }
  return null;
}

/**
 * Makes a picked photo ready to send: checks its type and size, then shrinks it to the
 * stored width so it passes the website's 4.5 MB request limit (and uploads fast on 3G).
 * A photo that is already small enough and can't be opened here is sent as it is.
 */
export async function prepareImage(file: File): Promise<PreparedImage> {
  const problem = imageUploadProblem(file);
  if (problem) return { error: problem };
  const bitmap = await decode(file);
  if (!bitmap) return file.size <= imageUpload.sendMaxBytes ? { file } : { error: imageTooBigToSend };
  const isSmallAlready = file.size <= imageUpload.sendMaxBytes && bitmap.width <= imageUpload.maxWidth;
  if (isSmallAlready) {
    bitmap.close();
    return { file };
  }
  const shrunk = await shrink(bitmap, file.name);
  return shrunk ? { file: shrunk } : { error: imageTooBigToSend };
}

/** Shown when the upload request itself fails (connection dropped, or rejected before reaching our server). */
export const uploadFailedMessage = "The upload didn't go through. Check your connection and try again.";
