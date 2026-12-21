import { notificationCategories } from "@cmp/shared/notifications";
import type { ObjectLiteral, Repository } from "typeorm";
import { z } from "zod";

/** Staff and sponsor feeds share one shape; `owner` is the column naming the recipient (`userId` or `email`). */
export type Owner = { property: "userId" | "email"; value: string };

export const feedQuery = z.object({
  category: z.enum(notificationCategories).optional().catch(undefined),
  status: z.enum(["all", "unread", "read", "archived"]).catch("all"),
  range: z.enum(["all", "today", "7d", "30d"]).catch("all"),
  q: z.string().trim().max(80).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(50).catch(20),
});
export type FeedQuery = z.infer<typeof feedQuery>;

export const bulkSchema = z.object({ ids: z.array(z.uuid()).min(1).max(100), action: z.enum(["read", "unread", "archive"]) });

const columnOf = (owner: Owner) => (owner.property === "userId" ? "user_id" : "email");

function rangeStart(range: FeedQuery["range"], now = new Date()): Date | null {
  if (range === "all") return null;
  if (range === "today") return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return new Date(now.getTime() - (range === "7d" ? 7 : 30) * 86_400_000);
}

function filtered<T extends ObjectLiteral>(repository: Repository<T>, owner: Owner, query: FeedQuery) {
  const builder = repository.createQueryBuilder("n").where(`n.${owner.property} = :owner`, { owner: owner.value });
  builder.andWhere(query.status === "archived" ? "n.archivedAt IS NOT NULL" : "n.archivedAt IS NULL");
  if (query.status === "unread") builder.andWhere("n.readAt IS NULL");
  if (query.status === "read") builder.andWhere("n.readAt IS NOT NULL");
  if (query.category) builder.andWhere("n.category = :category", { category: query.category });
  const from = rangeStart(query.range);
  if (from) builder.andWhere("n.createdAt >= :from", { from });
  if (query.q) builder.andWhere("(n.title ILIKE :q OR n.body ILIKE :q)", { q: `%${query.q.replace(/[%_]/g, "\\$&")}%` });
  return builder;
}

export type FeedSummary = { total: number; unread: number; byCategory: Record<string, { total: number; today: number }> };

/** Counts for the summary cards and tabs (archived notifications are not counted). */
export async function summarize<T extends ObjectLiteral>(repository: Repository<T>, owner: Owner, now = new Date()): Promise<FeedSummary> {
  const start = rangeStart("today", now) as Date;
  const rows = await repository.createQueryBuilder("n")
    .select("n.category", "category")
    .addSelect("count(*)::int", "total")
    .addSelect("count(*) FILTER (WHERE n.created_at >= :start)::int", "today")
    .addSelect("count(*) FILTER (WHERE n.read_at IS NULL)::int", "unread")
    .where(`n.${owner.property} = :owner AND n.archivedAt IS NULL`, { owner: owner.value, start })
    .groupBy("n.category")
    .getRawMany<{ category: string; total: number; today: number; unread: number }>();
  const summary: FeedSummary = { total: 0, unread: 0, byCategory: {} };
  for (const row of rows) {
    summary.total += Number(row.total);
    summary.unread += Number(row.unread);
    summary.byCategory[row.category] = { total: Number(row.total), today: Number(row.today) };
  }
  return summary;
}

export async function listFeed<T extends ObjectLiteral>(repository: Repository<T>, owner: Owner, query: FeedQuery): Promise<{ items: T[]; total: number }> {
  const [items, total] = await filtered(repository, owner, query).orderBy("n.createdAt", "DESC").skip((query.page - 1) * query.pageSize).take(query.pageSize).getManyAndCount();
  return { items, total };
}

export async function unreadCount<T extends ObjectLiteral>(repository: Repository<T>, owner: Owner): Promise<number> {
  return repository.createQueryBuilder("n").where(`n.${owner.property} = :owner AND n.readAt IS NULL AND n.archivedAt IS NULL`, { owner: owner.value }).getCount();
}

/** Applies read / unread / archive to the owner's own notifications only (ids of others are ignored). */
export async function applyAction<T extends ObjectLiteral>(repository: Repository<T>, owner: Owner, ids: string[], action: "read" | "unread" | "archive"): Promise<number> {
  const changes = { read: { readAt: new Date() }, unread: { readAt: null }, archive: { archivedAt: new Date(), readAt: new Date() } }[action];
  const result = await repository.createQueryBuilder().update().set(changes as never).where(`${columnOf(owner)} = :owner AND id IN (:...ids)`, { owner: owner.value, ids }).execute();
  return result.affected ?? 0;
}

export async function markAllRead<T extends ObjectLiteral>(repository: Repository<T>, owner: Owner): Promise<void> {
  await repository.createQueryBuilder().update().set({ readAt: new Date() } as never).where(`${columnOf(owner)} = :owner AND read_at IS NULL`, { owner: owner.value }).execute();
}
