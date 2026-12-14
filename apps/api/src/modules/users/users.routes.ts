import { roles } from "@cmp/shared/enums";
import { Router } from "express";
import { Not } from "typeorm";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../../auth/password";
import { deleteUserSessions } from "../../auth/sessions";
import { dataSource } from "../../data-source";
import { User } from "../../entities";
import { badRequest, notFound, param, parse } from "../../lib/http";

const users = () => dataSource.getRepository(User);

/** Guards against locking everyone out: true if another active administrator exists. */
async function hasOtherActiveAdmin(exceptId: string): Promise<boolean> {
  return users().existsBy({ role: "admin", active: true, id: Not(exceptId) });
}

const newUserSchema = z.object({
  name: z.string().trim().min(2, "Enter a name.").max(120),
  email: z.email("Enter a valid email.").trim().toLowerCase(),
  role: z.enum(roles),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters.`).max(200),
});

export const adminUserRoutes = Router();
adminUserRoutes.use("/users", requirePermission("users:manage"));

adminUserRoutes.get("/users", async (_request, response) => {
  response.json(await users().find({ order: { name: "ASC" } }));
});

adminUserRoutes.post("/users", async (request, response) => {
  const admin = currentUser(request);
  const { password, ...data } = parse(newUserSchema, request.body);
  if (await users().existsBy({ email: data.email })) throw badRequest("A staff account with this email already exists.");
  const user = await users().save(users().create({ ...data, passwordHash: await hashPassword(password) }));
  await audit({ userId: admin.id, action: "create", entity: "user", entityId: user.id, summary: `Created ${user.role} account for ${user.email}` });
  response.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role });
});

const updateSchema = z.object({
  name: newUserSchema.shape.name.optional(),
  email: newUserSchema.shape.email.optional(),
  role: z.enum(roles).optional(),
  active: z.boolean().optional(),
  /** Admin-set replacement for a forgotten password; the person is signed out everywhere. */
  password: newUserSchema.shape.password.optional(),
});

adminUserRoutes.patch("/users/:id", async (request, response) => {
  const admin = currentUser(request);
  const id = param(request, "id");
  const { password, ...changes } = parse(updateSchema, request.body);
  const user = await users().findOneBy({ id });
  if (!user) throw notFound();
  const changesAccess = (changes.role !== undefined && changes.role !== user.role) || (changes.active !== undefined && changes.active !== user.active) || password !== undefined;
  if (id === admin.id && changesAccess) throw badRequest("You can't change your own role, status or password here. Use “My account” for your password.");
  if (changes.email && changes.email !== user.email && (await users().existsBy({ email: changes.email }))) throw badRequest("A staff account with this email already exists.");
  const losesAdmin = user.role === "admin" && ((changes.role && changes.role !== "admin") || changes.active === false);
  if (losesAdmin && !(await hasOtherActiveAdmin(id))) throw badRequest("Keep at least one active administrator.");

  await users().update(id, { ...changes, ...(password ? { passwordHash: await hashPassword(password) } : {}) });
  if (changes.active === false || password || (changes.role && changes.role !== user.role)) await deleteUserSessions(id);
  const summary = JSON.stringify({ ...changes, ...(password ? { password: "reset" } : {}) });
  await audit({ userId: admin.id, action: "update", entity: "user", entityId: id, summary: `Updated ${user.email}: ${summary}` });
  response.status(204).end();
});
