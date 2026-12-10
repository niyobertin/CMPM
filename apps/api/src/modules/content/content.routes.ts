import { entryStatuses } from "@cmp/shared/enums";
import { resources } from "@cmp/shared/resources";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { ContentEntry } from "../../entities";
import { announceIfNew } from "../email/announce";
import { param, parse } from "../../lib/http";
import * as content from "./content.service";

/** Public: published entries of one type, in admin order. */
export const publicContentRoutes = Router();

publicContentRoutes.get("/content/:type", async (request, response) => {
  const type = content.contentType(param(request, "type"));
  const list = await content.listEntries(type, "published");
  response.json(list.map(({ slug, sortOrder, data, createdAt, updatedAt }) => ({ slug, sortOrder, data, createdAt, updatedAt })));
});

/** Staff: full CRUD. */
export const adminContentRoutes = Router();

const saveSchema = z.object({ slug: z.string().optional(), status: z.enum(entryStatuses), data: z.record(z.string(), z.unknown()) });
const read = requirePermission("content:read");
const write = requirePermission("content:write");

adminContentRoutes.get("/content-counts", read, async (_request, response) => {
  response.json(await content.countByType());
});

adminContentRoutes.get("/content/:type", read, async (request, response) => {
  response.json(await content.listEntries(content.contentType(param(request, "type"))));
});

adminContentRoutes.get("/content/:type/:id", read, async (request, response) => {
  response.json(await content.getEntry(content.contentType(param(request, "type")), param(request, "id")));
});

adminContentRoutes.post("/content/:type", write, async (request, response) => {
  const type = content.contentType(param(request, "type"));
  const user = currentUser(request);
  const entry = await content.createEntry(type, { ...parse(saveSchema, request.body), userId: user.id });
  await audit({ userId: user.id, action: "create", entity: type, entityId: entry.id, summary: `Created ${resources[type].singular} “${content.entryTitle(type, entry.data)}” (${entry.status})` });
  await announceIfNew(entry, user.id);
  response.status(201).json(entry);
});

adminContentRoutes.put("/content/:type/:id", write, async (request, response) => {
  const type = content.contentType(param(request, "type"));
  const user = currentUser(request);
  const entry = await content.updateEntry(type, param(request, "id"), { ...parse(saveSchema, request.body), userId: user.id });
  await audit({ userId: user.id, action: "update", entity: type, entityId: entry.id, summary: `Updated ${resources[type].singular} “${content.entryTitle(type, entry.data)}” (${entry.status})` });
  await announceIfNew(entry, user.id);
  response.json(entry);
});

adminContentRoutes.patch("/content/:type/:id/status", write, async (request, response) => {
  const type = content.contentType(param(request, "type"));
  const user = currentUser(request);
  const { status } = parse(z.object({ status: z.enum(entryStatuses) }), request.body);
  const entry = await content.getEntry(type, param(request, "id"));
  await dataSource.getRepository(ContentEntry).update(entry.id, { status, updatedBy: user.id });
  const verb = status === "published" ? "Published" : "Unpublished";
  await audit({ userId: user.id, action: status === "published" ? "publish" : "unpublish", entity: type, entityId: entry.id, summary: `${verb} “${content.entryTitle(type, entry.data)}”` });
  await announceIfNew({ ...entry, status }, user.id);
  response.status(204).end();
});

adminContentRoutes.post("/content/:type/:id/move", write, async (request, response) => {
  const { direction } = parse(z.object({ direction: z.enum(["up", "down"]) }), request.body);
  await content.moveEntry(content.contentType(param(request, "type")), param(request, "id"), direction);
  response.status(204).end();
});

adminContentRoutes.delete("/content/:type/:id", write, async (request, response) => {
  const type = content.contentType(param(request, "type"));
  const user = currentUser(request);
  const entry = await content.getEntry(type, param(request, "id"));
  await dataSource.getRepository(ContentEntry).delete(entry.id);
  await audit({ userId: user.id, action: "delete", entity: type, entityId: entry.id, summary: `Deleted ${resources[type].singular} “${content.entryTitle(type, entry.data)}”` });
  response.status(204).end();
});
