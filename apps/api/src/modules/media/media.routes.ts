import { localizedSchema } from "@cmp/shared/validation";
import type { LocalizedText } from "@cmp/shared/localized";
import { imageUpload as rules, videoUpload } from "@cmp/shared/uploads";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ContentEntry, Media } from "../../entities";
import { badRequest, notFound, param, parse } from "../../lib/http";
import { localContentType, readLocalImage, removeImage, storeImage, storeVideo, videoKind } from "./storage";

export const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: rules.maxBytes, files: rules.filesPerUpload } });
const videoUploader = multer({ storage: multer.memoryStorage(), limits: { fileSize: videoUpload.maxBytes, files: 1 } });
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

adminMediaRoutes.post("/media", requirePermission("media:write"), imageUpload.single("file"), async (request, response) => {
  const user = currentUser(request);
  const file = checkImage(request.file);
  const alt = parse(localizedSchema(false), JSON.parse(String(request.body.alt ?? '{"en":""}'))) as LocalizedText;
  alt.en ||= file.originalname.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");

  const stored = await storeImage(file.buffer, "media");
  const item = await media().save(media().create({ ...stored, alt, uploadedBy: user.id }));
  await audit({ userId: user.id, action: "upload", entity: "media", entityId: item.id, summary: `Uploaded “${alt.en}”` });
  response.status(201).json(item);
});

/** Stores one mp4/webm video (e.g. for an event) and returns its address. */
adminMediaRoutes.post("/media/video", requirePermission("media:write"), videoUploader.single("file"), async (request, response) => {
  const user = currentUser(request);
  const file = request.file;
  if (!file) throw badRequest("Choose a video to upload.");
  const extension = (videoUpload.types as readonly string[]).includes(file.mimetype) ? videoKind(file.buffer) : null;
  if (!extension) throw badRequest(`Upload an ${videoUpload.formats} video.`);
  const stored = await storeVideo(file.buffer, extension, "videos");
  await audit({ userId: user.id, action: "upload", entity: "media", summary: `Uploaded video “${file.originalname}”` });
  response.status(201).json(stored);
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
  await removeImage(item.storageKey);
  await audit({ userId: user.id, action: "delete", entity: "media", entityId: item.id, summary: `Deleted image “${item.alt.en}”` });
  response.status(204).end();
});

/** Serves images saved on local disk (development without Cloudinary). */
export const localMediaRoutes = Router();

localMediaRoutes.get("/media/:file", async (request, response) => {
  const body = await readLocalImage(param(request, "file"));
  if (!body) throw notFound();
  response.set({ "Content-Type": localContentType(param(request, "file")), "Cache-Control": "public, max-age=31536000, immutable", "Cross-Origin-Resource-Policy": "cross-origin" }).send(body);
});
