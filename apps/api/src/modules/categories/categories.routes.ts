import { projectCategorySchema } from "@cmp/shared/project-categories";
import { Router } from "express";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { param, parse } from "../../lib/http";
import * as categories from "./categories.service";

/** Public: the active categories in menu order. The website's Projects menu is built from this list. */
export const publicCategoryRoutes = Router();

publicCategoryRoutes.get("/project-categories", async (_request, response) => {
  const list = await categories.listCategories(true);
  response.json(list.map(({ slug, name, sortOrder }) => ({ slug, name, sortOrder })));
});

/** Staff: manage categories. Reading is open to anyone who can read content; changing needs content:write. */
export const adminCategoryRoutes = Router();
const read = requirePermission("content:read");
const write = requirePermission("content:write");

adminCategoryRoutes.get("/project-categories", read, async (_request, response) => {
  const [list, counts] = await Promise.all([categories.listCategories(), categories.projectCounts()]);
  response.json(list.map((category) => ({ ...category, projects: counts[category.slug] ?? 0 })));
});

adminCategoryRoutes.post("/project-categories", write, async (request, response) => {
  const user = currentUser(request);
  const category = await categories.createCategory(parse(projectCategorySchema, request.body), user.id);
  await audit({ userId: user.id, action: "create", entity: "project_category", entityId: category.id, summary: `Created project category “${category.name.en}”` });
  response.status(201).json(category);
});

adminCategoryRoutes.put("/project-categories/:id", write, async (request, response) => {
  const user = currentUser(request);
  const category = await categories.updateCategory(param(request, "id"), parse(projectCategorySchema, request.body), user.id);
  await audit({ userId: user.id, action: "update", entity: "project_category", entityId: category.id, summary: `Updated project category “${category.name.en}”` });
  response.json(category);
});

adminCategoryRoutes.patch("/project-categories/:id/active", write, async (request, response) => {
  const user = currentUser(request);
  const { active } = parse(z.object({ active: z.boolean() }), request.body);
  const category = await categories.setActive(param(request, "id"), active, user.id);
  await audit({ userId: user.id, action: active ? "publish" : "unpublish", entity: "project_category", entityId: category.id, summary: `${active ? "Activated" : "Deactivated"} project category “${category.name.en}”` });
  response.status(204).end();
});

adminCategoryRoutes.post("/project-categories/:id/move", write, async (request, response) => {
  const { direction } = parse(z.object({ direction: z.enum(["up", "down"]) }), request.body);
  await categories.moveCategory(param(request, "id"), direction);
  response.status(204).end();
});

adminCategoryRoutes.delete("/project-categories/:id", write, async (request, response) => {
  const user = currentUser(request);
  const category = await categories.deleteCategory(param(request, "id"));
  await audit({ userId: user.id, action: "delete", entity: "project_category", entityId: category.id, summary: `Deleted project category “${category.name.en}”` });
  response.status(204).end();
});
