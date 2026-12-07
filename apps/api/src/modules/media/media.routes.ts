import { localizedSchema } from "@cmp/shared/validation";
import type { LocalizedText } from "@cmp/shared/localized";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ContentEntry, Media } from "../../entities";
import { badRequest, notFound, param, parse } from "../../lib/http";
import { readLocalImage, removeImage, storeImage } from "./storage";

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"];

export const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1 } });
const media = () => dataSource.getRepository(Media);

/** Number of content entries whose data mentions `url`. */
async function usageCount(url: string): Promise<number> {
  return dataSource.getRepository(ContentEntry).createQueryBuilder("e").where("e.data::text LIKE :pattern", { pattern: `%${url}%` }).getCount();
}

export function checkImage(file: Express.Multer.File | undefined): Express.Multer.File {
  if (!file) throw badRequest("Choose a photo to upload.");
  if (!ACCEPTED.includes(file.mimetype)) throw badRequest("Upload a JPG, PNG, WebP, AVIF or HEIC photo.");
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
  response.set({ "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "Cross-Origin-Resource-Policy": "cross-origin" }).send(body);
});
