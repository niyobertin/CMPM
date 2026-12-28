import { pageOfQuery, wantsPage, withinDays } from "../../lib/paged-query";
import { Router } from "express";
import { requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { AuditLog } from "../../entities";

export const adminAuditRoutes = Router();

const signInActions = ["login", "login_failed", "logout"];

const publicRow = ({ id, action, entity, entityId, summary, createdAt, user }: AuditLog) => ({ id, action, entity, entityId, summary, createdAt, userName: user?.name ?? null });

/** One page of the whole log for the period, with the figures the screen's cards show. */
async function auditPage(query: Record<string, unknown>, entityId?: string) {
  const everything = dataSource.getRepository(AuditLog).createQueryBuilder("a").leftJoinAndSelect("a.user", "user");
  if (entityId) everything.andWhere("a.entityId = :entityId", { entityId });
  const all = await everything.getCount();
  const found = withinDays(everything, query);
  const signIns = await found.clone().andWhere("a.action IN (:...signInActions)", { signInActions }).getCount();
  const { people } = await found.clone().select("count(DISTINCT user.name)::int", "people").getRawOne();
  const page = await pageOfQuery(found, query);
  return { ...page, items: (page.items as AuditLog[]).map(publicRow), all, signIns, people: people as number };
}

adminAuditRoutes.get("/audit", requirePermission("audit:read"), async (request, response) => {
  // ?entityId= shows the history of one record (e.g. one donation).
  const entityId = typeof request.query.entityId === "string" && /^[0-9a-f-]{36}$/i.test(request.query.entityId) ? request.query.entityId : undefined;
  if (wantsPage(request.query)) return void response.json(await auditPage(request.query, entityId));
  const limit = Math.min(Number(request.query.limit) || 100, 500);
  const rows = await dataSource.getRepository(AuditLog).find({ where: entityId ? { entityId } : {}, relations: { user: true }, order: { createdAt: "DESC" }, take: limit });
  response.json(rows.map(publicRow));
});
