import { Router } from "express";
import { requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { AuditLog } from "../../entities";

export const adminAuditRoutes = Router();

adminAuditRoutes.get("/audit", requirePermission("audit:read"), async (request, response) => {
  const limit = Math.min(Number(request.query.limit) || 100, 500);
  // ?entityId= shows the history of one record (e.g. one donation).
  const entityId = typeof request.query.entityId === "string" && /^[0-9a-f-]{36}$/i.test(request.query.entityId) ? request.query.entityId : undefined;
  const rows = await dataSource.getRepository(AuditLog).find({ where: entityId ? { entityId } : {}, relations: { user: true }, order: { createdAt: "DESC" }, take: limit });
  response.json(rows.map(({ id, action, entity, entityId: recordId, summary, createdAt, user }) => ({ id, action, entity, entityId: recordId, summary, createdAt, userName: user?.name ?? null })));
});
