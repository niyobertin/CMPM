import { localizedSchema } from "@cmp/shared/validation";
import type { LocalizedText } from "@cmp/shared/localized";
import { imageUpload as rules, isVideoType, looksLikeVideo, videoUpload } from "@cmp/shared/uploads";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ContentEntry, Media } from "../../entities";
import { badRequest, notFound, param, parse } from "../../lib/http";
import { contentTypeOf, inspectCloudinaryVideo, localFilePath, removeImage, signVideoUpload, storeImage, storeVideo } from "./storage";

export const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: rules.maxBytes, files: rules.filesPerUpload } });
/** The Media library takes photos and videos; each kind is checked against its own limit below. */
const mediaUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: videoUpload.maxBytes, files: 1 } });
const media = () => dataSource.getRepository(Media);

/** Number of content entries whose data mentions `url`. */
async function usageCount(url: string): Promise<number> {
  return dataSource.getRepository(ContentEntry).createQueryBuilder("e").where("e.data::text LIKE :pattern", { pattern: `%${url}%` }).getCount();
}

export function checkImage(file: Express.Multer.File | undefined): Express.Multer.File {
  if (!file) throw badRequest("Choose a photo to upload.");
  if (!(rules.types as readonly string[]).includes(file.mimetype)) throw badRequest(`Upload a ${rules.formats} photo.`);
  return file;
}

export const adminMediaRoutes = Router();

adminMediaRoutes.get("/media", requirePermission("content:read"), async (request, response) => {
  const items = await media().find({ order: { createdAt: "DESC", url: "ASC" } });
  const withUsage = request.query.usage === "1";
  response.json(withUsage ? await Promise.all(items.map(async (item) => ({ ...item, usedBy: await usageCount(item.url) }))) : items);
});

function readAlt(request: Parameters<typeof currentUser>[0], fallbackName: string): LocalizedText {
  const alt = parse(localizedSchema(false), JSON.parse(String(request.body.alt ?? '{"en":""}'))) as LocalizedText;
  alt.en ||= fallbackName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  return alt;
}

/** A video file must have a video type, be within the size limit and really start like an MP4 or WebM file. */
export function checkVideo(file: Express.Multer.File): "video/mp4" | "video/webm" {
  if (!isVideoType(file.mimetype)) throw badRequest(`Upload a ${videoUpload.formats} video.`);
  if (file.size > videoUpload.maxBytes) throw badRequest(`Videos can be up to ${Math.round(videoUpload.maxBytes / 1024 / 1024)} MB.`);
  if (!looksLikeVideo(file.buffer.subarray(0, 16), file.mimetype)) throw badRequest(`That file isn't a real ${videoUpload.formats} video.`);
  return file.mimetype as "video/mp4" | "video/webm";
}

adminMediaRoutes.post("/media", requirePermission("media:write"), mediaUpload.single("file"), async (request, response) => {
  const user = currentUser(request);
  const file = request.file;
  if (!file) throw badRequest("Choose a photo or video to upload.");
  const alt = readAlt(request, file.originalname);
  const isVideo = isVideoType(file.mimetype);
  if (!isVideo && file.size > rules.maxBytes) throw badRequest(`Photos can be up to ${Math.round(rules.maxBytes / 1024 / 1024)} MB.`);

  const stored = isVideo ? { kind: "video" as const, ...(await storeVideo(file.buffer, checkVideo(file))) } : { kind: "image" as const, ...(await storeImage(checkImage(file).buffer, "media")) };
  const item = await media().save(media().create({ ...stored, alt, uploadedBy: user.id }));
  await audit({ userId: user.id, action: "upload", entity: "media", entityId: item.id, summary: `Uploaded ${stored.kind} “${alt.en}”` });
  response.status(201).json(item);
});

/** Step 1 of a large video upload: signed parameters for sending the file straight from the browser to Cloudinary. `mode: "server"` = no Cloudinary, upload through the API instead. */
adminMediaRoutes.post("/media/video/sign", requirePermission("media:write"), (_request, response) => {
  const signed = signVideoUpload();
  response.json(signed ? { mode: "direct", ...signed, maxBytes: videoUpload.maxBytes } : { mode: "server", maxBytes: videoUpload.maxBytes });
});

/** Step 2: the browser finished the direct upload. We ask Cloudinary what it holds and record that. */
adminMediaRoutes.post("/media/video/register", requirePermission("media:write"), async (request, response) => {
  const user = currentUser(request);
  const { publicId, alt } = parse(z.object({ publicId: z.string().min(10).max(200), alt: localizedSchema(false) }), request.body);
  const found = await inspectCloudinaryVideo(publicId);
  if (!found) throw badRequest("We couldn't find that video on the storage service. Please upload it again.");
  if (!videoUpload.extensions.includes(found.format as "mp4" | "webm") || found.size > videoUpload.maxBytes) {
    await removeImage(found.storageKey, "video");
    throw badRequest(`Videos must be ${videoUpload.formats} and up to ${Math.round(videoUpload.maxBytes / 1024 / 1024)} MB.`);
  }
  const text = { ...(alt as LocalizedText) };
  text.en ||= "Video";
  const { format: _format, ...stored } = found;
  const item = await media().save(media().create({ ...stored, kind: "video", alt: text, uploadedBy: user.id }));
  await audit({ userId: user.id, action: "upload", entity: "media", entityId: item.id, summary: `Uploaded video “${text.en}”` });
  response.status(201).json(item);
});

adminMediaRoutes.patch("/media/:id", requirePermission("media:write"), async (request, response) => {
  const { alt } = parse(z.object({ alt: localizedSchema(true) }), request.body);
  await media().update(param(request, "id"), { alt: alt as LocalizedText });
  response.status(204).end();
});

adminMediaRoutes.delete("/media/:id", requirePermission("media:write"), async (request, response) => {
  const user = currentUser(request);
  const item = await media().findOneBy({ id: param(request, "id") });
  if (!item) throw notFound();
  await media().delete(item.id);
  await removeImage(item.storageKey, item.kind);
  await audit({ userId: user.id, action: "delete", entity: "media", entityId: item.id, summary: `Deleted ${item.kind} “${item.alt.en}”` });
  response.status(204).end();
});

/** Serves photos and videos saved on local disk (development without Cloudinary). Videos support Range requests, so they can be scrubbed. */
export const localMediaRoutes = Router();

localMediaRoutes.get("/media/:file", (request, response, next) => {
  const name = param(request, "file");
  const file = localFilePath(name);
  if (!file) return next(notFound());
  response.sendFile(file, { dotfiles: "allow", headers: { "Content-Type": contentTypeOf(name), "Cache-Control": "public, max-age=31536000, immutable", "Cross-Origin-Resource-Policy": "cross-origin" } }, (error) => {
    if (error) next(notFound());
  });
});
