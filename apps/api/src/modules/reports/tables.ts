import { RWF_PER_USD } from "@cmp/shared/sponsorship";
import { dataSource } from "../../data-source";
import { countedCampaignGifts, countedDonations } from "../sponsorship/funding";
import { confirmed, type Filters } from "./filters";

/** The report pages' tables. Filtering, ordering and paging all happen in the database. */
type Table = {
  /** Rows of this view; `at` is the date and time of the latest record behind each row. */
  from: (filters: Filters) => { sql: string; params: unknown[] };
  order: string;
  search?: string;
  status?: string;
};

/** Money rows added up in USD cents (francs converted at the shared rate). */
const usd = (amount: string, currency: string) => `coalesce(round(sum(CASE WHEN ${currency} = 'RWF' THEN ${amount} * 100.0 / ${RWF_PER_USD} ELSE ${amount} END)), 0)::float8`;
const paidAt = "max(coalesce(d.confirmed_at, d.created_at))";

/** Confirmed gifts grouped by one expression. */
function breakdown(key: string, order: string): Table {
  return {
    order,
    from: (filters) => {
      const { where, params } = confirmed(filters);
      return { sql: `SELECT ${key} AS key, count(*)::int AS gifts, ${usd("d.amount_minor", "d.currency")} AS total, ${paidAt} AS at FROM donations d WHERE ${where} GROUP BY 1`, params };
    },
  };
}

const donors: Table = {
  order: "total DESC, name",
  search: "name",
  from: (filters) => {
    const { where, params } = confirmed(filters);
    return { sql: `SELECT coalesce(o.organization, o.name) AS key, coalesce(o.organization, o.name) AS name, count(*)::int AS gifts, ${usd("d.amount_minor", "d.currency")} AS total, ${paidAt} AS at FROM donations d JOIN donors o ON o.id = d.donor_id WHERE ${where} GROUP BY 1, 2`, params };
  },
};

const campaignTitle = "coalesce(nullif(c.data->'title'->>'en', ''), c.slug)";

const byCampaign: Table = {
  order: "total DESC, name",
  search: "name",
  from: (filters) => {
    const { where, params } = confirmed(filters);
    return { sql: `SELECT d.campaign_slug AS key, coalesce(${campaignTitle}, d.campaign_slug, 'No campaign') AS name, count(*)::int AS gifts, ${usd("d.amount_minor", "d.currency")} AS total, ${paidAt} AS at FROM donations d LEFT JOIN content_entries c ON c.type = 'campaigns' AND c.slug = d.campaign_slug WHERE ${where} GROUP BY 1, 2`, params };
  },
};

/** Every child: goal, direct gifts and allocations from the fund (USD cents), and how far that goes. */
const children: Table = {
  order: "name, key",
  search: "name",
  status: "status",
  from: () => ({
    params: [],
    sql: `SELECT key, name, gifts, allocated, goal, at,
            CASE WHEN goal > 0 AND gifts + allocated >= goal THEN 'Fully funded' WHEN gifts + allocated > 0 THEN 'Partly funded' ELSE 'Not yet funded' END AS status
          FROM (SELECT s.id AS key, s.full_name AS name, s.goal_minor::float8 AS goal, g.gifts, g.at,
                  coalesce((SELECT round(sum(a.amount_minor * 100.0 / ${RWF_PER_USD})) FROM allocations a WHERE a.student_id = s.id), 0)::float8 AS allocated
                FROM students s CROSS JOIN LATERAL (
                  SELECT ${usd("d.amount_minor", "d.currency")} AS gifts, ${paidAt} AS at
                  FROM donations d WHERE d.student_id = s.id AND ${countedDonations("d")} AND d.currency IN ('RWF', 'USD')) g) child`,
  }),
};

/** Every campaign with what it has raised since it started. */
const progress: Table = {
  order: "name, key",
  search: "name",
  status: "status",
  from: () => ({
    params: [],
    sql: `SELECT c.slug AS key, ${campaignTitle} AS name, CASE WHEN c.status = 'published' THEN 'Published' ELSE 'Draft' END AS status,
            c.data->>'endsOn' AS ends, c.data->>'goal' AS goal, coalesce(c.data->>'currency', 'USD') AS currency, t.gifts, t.total, t.at
          FROM content_entries c CROSS JOIN LATERAL (
            SELECT count(*)::int AS gifts, ${usd("d.amount_minor", "d.currency")} AS total, ${paidAt} AS at
            FROM donations d WHERE d.campaign_slug = c.slug AND ${countedCampaignGifts()}) t
          WHERE c.type = 'campaigns'`,
  }),
};

const inKind: Table = {
  order: "key",
  from: () => ({
    params: [],
    sql: `SELECT status AS key, count(*)::int AS gifts, coalesce(sum(received_quantity), 0)::float8 AS received,
            coalesce(sum(estimated_value_minor), 0)::float8 AS estimated, max(created_at) AS at
          FROM gifts GROUP BY 1`,
  }),
};

export const reportTables = {
  months: breakdown("to_char(d.created_at AT TIME ZONE 'Africa/Kigali', 'YYYY-MM')", "key DESC"),
  channels: breakdown("d.method", "total DESC, key"),
  purposes: breakdown("d.purpose", "total DESC, key"),
  campaigns: byCampaign,
  donors,
  children,
  progress,
  "in-kind": inKind,
} satisfies Record<string, Table>;

export type ReportViewId = keyof typeof reportTables;
export type TableQuery = { filters: Filters; q?: string; status?: string; page: number; pageSize: number; all: boolean };

/** One page of a view (or every matching row, for an export), with how many rows match. */
export async function readTable(view: ReportViewId, { filters, q, status, page, pageSize, all }: TableQuery) {
  const table: Table = reportTables[view];
  const { sql, params } = table.from(filters);
  const conditions: string[] = [];
  if (q && table.search) conditions.push(`${table.search} ILIKE $${params.push(`%${q.replace(/[\\%_]/g, "\\$&")}%`)}`);
  if (status && table.status) conditions.push(`${table.status} = $${params.push(status)}`);
  const matching = `FROM (${sql}) AS view_rows${conditions.length ? ` WHERE ${conditions.join(" AND ")}` : ""}`;
  const [{ total }] = await dataSource.query(`SELECT count(*)::int AS total ${matching}`, params);
  const current = all ? 1 : Math.min(page, Math.max(1, Math.ceil(total / pageSize)));
  const window = all ? "" : ` LIMIT ${pageSize} OFFSET ${(current - 1) * pageSize}`;
  const rows = await dataSource.query(`SELECT * ${matching} ORDER BY ${table.order}${window}`, params);
  return { rows, total, page: current, pageSize: all ? total : pageSize };
}
