import { Router } from "express";
import { requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";

type Row = { key: string | null; currency: string; total: string; count: string };

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Confirmed cash grouped by one column, per currency (never mixed). Estimated gift values are reported separately. */
async function grouped(expression: string, from?: string, to?: string): Promise<Row[]> {
  const params: unknown[] = [];
  let where = "status = 'succeeded' AND is_test = false";
  if (from) where += ` AND created_at >= ($${params.push(from)}::date AT TIME ZONE 'Africa/Kigali')`;
  if (to) where += ` AND created_at < (($${params.push(to)}::date + 1) AT TIME ZONE 'Africa/Kigali')`;
  return dataSource.query(
    `SELECT ${expression} AS key, currency, sum(amount_minor)::text AS total, count(*)::text AS count
     FROM donations WHERE ${where} GROUP BY 1, 2 ORDER BY 1, 2`,
    params,
  );
}

function giftSummary() {
  return dataSource.query(
    `SELECT status AS key, count(*)::text AS count, coalesce(sum(estimated_value_minor), 0)::text AS estimated,
            coalesce(sum(received_quantity), 0)::text AS received
     FROM gifts GROUP BY 1 ORDER BY 1`,
  );
}

export const adminReportRoutes = Router();

adminReportRoutes.get("/reports", requirePermission("donations:read"), async (request, response) => {
  const from = isDate(request.query.from) ? request.query.from : undefined;
  const to = isDate(request.query.to) ? request.query.to : undefined;
  const [byMonth, byMethod, byPurpose, byCampaign, totals, gifts, pending] = await Promise.all([
    grouped("to_char(created_at AT TIME ZONE 'Africa/Kigali', 'YYYY-MM')", from, to),
    grouped("method", from, to),
    grouped("purpose", from, to),
    grouped("campaign_slug", from, to),
    grouped("'all'", from, to),
    giftSummary(),
    dataSource.query(`SELECT count(*)::int AS count FROM donations WHERE status = 'pending' AND is_test = false`),
  ]);
  response.json({ from: from ?? null, to: to ?? null, totals, byMonth, byMethod, byPurpose, byCampaign, gifts, pendingCount: pending[0].count });
});
