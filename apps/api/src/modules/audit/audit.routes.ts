import { Router } from "express";
import { requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { AuditLog } from "../../entities";

export const adminAuditRoutes = Router();

adminAuditRoutes.get("/audit", requirePermission("audit:read"), async (request, response) => {
  const limit = Math.min(Number(request.query.limit) || 100, 500);
  const rows = await dataSource.getRepository(AuditLog).find({ relations: { user: true }, order: { createdAt: "DESC" }, take: limit });
  response.json(rows.map(({ id, action, entity, summary, createdAt, user }) => ({ id, action, entity, summary, createdAt, userName: user?.name ?? null })));
});
