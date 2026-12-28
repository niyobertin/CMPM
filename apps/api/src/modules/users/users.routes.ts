import { roles } from "@cmp/shared/enums";
import { Router } from "express";
import { randomBytes } from "node:crypto";
import { IsNull, Not } from "typeorm";
import { z } from "zod";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../../auth/password";
import { deleteUserSessions } from "../../auth/sessions";
import { dataSource } from "../../data-source";
import { User } from "../../entities";
import { badRequest, notFound, param, parse } from "../../lib/http";
import { sendStaffInvitation } from "../email/staff-account";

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
/** Leaving the password empty generates one; either way it is emailed to the person. */
const invitationSchema = newUserSchema.extend({ password: z.preprocess((value) => value || undefined, newUserSchema.shape.password.optional()) });

export const adminUserRoutes = Router();
adminUserRoutes.use("/users", requirePermission("users:manage"));

adminUserRoutes.get("/users", async (_request, response) => {
  response.json(await users().find({ where: { removedAt: IsNull() }, order: { name: "ASC" } }));
});

adminUserRoutes.post("/users", async (request, response) => {
  const admin = currentUser(request);
  const { password = randomBytes(12).toString("base64url"), ...data } = parse(invitationSchema, request.body);
  const existing = await users().findOneBy({ email: data.email });
  if (existing && !existing.removedAt) throw badRequest("A staff account with this email already exists.");
  // A removed person who is added again gets their old account back, history included.
  const user = await users().save(users().create({ ...existing, ...data, active: true, removedAt: null, passwordTemporary: true, passwordHash: await hashPassword(password) }));
  await audit({ userId: admin.id, action: "create", entity: "user", entityId: user.id, summary: `Created ${user.role} account for ${user.email}` });
  const { ok: invited } = await sendStaffInvitation(user, password);
  response.status(201).json({ id: user.id, name: user.name, email: user.email, role: user.role, invited });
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
  const user = await users().findOneBy({ id, removedAt: IsNull() });
  if (!user) throw notFound();
  const changesAccess = (changes.role !== undefined && changes.role !== user.role) || (changes.active !== undefined && changes.active !== user.active) || password !== undefined;
  if (id === admin.id && changesAccess) throw badRequest("You can't change your own role, status or password here. Use “My account” for your password.");
  if (changes.email && changes.email !== user.email && (await users().existsBy({ email: changes.email }))) throw badRequest("A staff account with this email already exists.");
  const losesAdmin = user.role === "admin" && ((changes.role && changes.role !== "admin") || changes.active === false);
  if (losesAdmin && !(await hasOtherActiveAdmin(id))) throw badRequest("Keep at least one active administrator.");

  await users().update(id, { ...changes, ...(password ? { passwordHash: await hashPassword(password), passwordTemporary: true } : {}) });
  if (changes.active === false || password || (changes.role && changes.role !== user.role)) await deleteUserSessions(id);
  const summary = JSON.stringify({ ...changes, ...(password ? { password: "reset" } : {}) });
  await audit({ userId: admin.id, action: "update", entity: "user", entityId: id, summary: `Updated ${user.email}: ${summary}` });
  response.status(204).end();
});

/** Removes an account: no more sign-in and gone from the list, while past actions keep the person's name. */
adminUserRoutes.delete("/users/:id", async (request, response) => {
  const admin = currentUser(request);
  const id = param(request, "id");
  const user = await users().findOneBy({ id, removedAt: IsNull() });
  if (!user) throw notFound();
  if (id === admin.id) throw badRequest("You can't remove your own account.");
  if (user.role === "admin" && !(await hasOtherActiveAdmin(id))) throw badRequest("Keep at least one active administrator.");
  await users().update(id, { active: false, removedAt: new Date() });
  await deleteUserSessions(id);
  await audit({ userId: admin.id, action: "delete", entity: "user", entityId: id, summary: `Removed the ${user.role} account of ${user.email}` });
  response.status(204).end();
});
