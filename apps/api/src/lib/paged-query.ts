import type { ObjectLiteral, SelectQueryBuilder } from "typeorm";

/**
 * The period, status, order and page of a dashboard list, all applied in the database:
 * `?page=&pageSize=&from=&to=&sort=oldest&status=`. Dates are whole days in Kigali time.
 */
type Query = Record<string, unknown>;

const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const positive = (value: unknown, fallback: number) => (Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : fallback);

/** A list asks for a page with `?page=`; without it the route answers as it always did. */
export const wantsPage = (query: Query) => query.page !== undefined;

/** Narrows the query to the chosen days. */
export function withinDays<T extends ObjectLiteral>(builder: SelectQueryBuilder<T>, query: Query): SelectQueryBuilder<T> {
  const column = `${builder.alias}.createdAt`;
  if (isDay(query.from)) builder.andWhere(`${column} >= (:from::date AT TIME ZONE 'Africa/Kigali')`, { from: query.from });
  if (isDay(query.to)) builder.andWhere(`${column} < ((:to::date + 1) AT TIME ZONE 'Africa/Kigali')`, { to: query.to });
  return builder;
}

/** How many records of each status there are, for the summary cards. */
export async function countByStatus<T extends ObjectLiteral>(builder: SelectQueryBuilder<T>): Promise<Record<string, number>> {
  const rows: { status: string; count: number }[] = await builder.clone().select(`${builder.alias}.status`, "status").addSelect("count(*)::int", "count").groupBy(`${builder.alias}.status`).orderBy().getRawMany();
  return Object.fromEntries(rows.map((row) => [row.status, row.count]));
}

/** One ordered page and the number of matching records. `raw` is for queries that select plain columns. */
export async function pageOfQuery<T extends ObjectLiteral>(builder: SelectQueryBuilder<T>, query: Query, raw = false) {
  const direction = query.sort === "oldest" ? "ASC" : "DESC";
  const pageSize = Math.min(positive(query.pageSize, 20), 100);
  const total = await builder.getCount();
  const page = Math.min(positive(query.page, 1), Math.max(1, Math.ceil(total / pageSize)));
  const ordered = builder.orderBy(`${builder.alias}.createdAt`, direction).addOrderBy(`${builder.alias}.id`, direction);
  const skipped = (page - 1) * pageSize;
  const items = raw ? await ordered.offset(skipped).limit(pageSize).getRawMany() : await ordered.skip(skipped).take(pageSize).getMany();
  return { items, total, page, pageSize };
}
