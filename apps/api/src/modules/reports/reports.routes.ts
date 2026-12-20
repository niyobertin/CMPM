import { Router } from "express";
import { RWF_PER_USD } from "@cmp/shared/sponsorship";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { toCsv } from "../../lib/csv";
import { countedCampaignGifts, countedDonations } from "../sponsorship/funding";
import { sponsorMetrics } from "../sponsorship/admin-sponsors.service";


type Row = { key: string | null; currency: string; total: string; count: string };

const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Confirmed cash grouped by one column, per currency (never mixed). Estimated gift values are reported separately. */
async function grouped(expression: string, from?: string, to?: string): Promise<Row[]> {
  const params: unknown[] = [];
  let where = `status = 'succeeded'`;
  if (from) where += ` AND created_at >= ($${params.push(from)}::date AT TIME ZONE 'Africa/Kigali')`;
  if (to) where += ` AND created_at < (($${params.push(to)}::date + 1) AT TIME ZONE 'Africa/Kigali')`;
  return dataSource.query(
    `SELECT ${expression} AS key, currency, sum(amount_minor)::text AS total, count(*)::text AS count
     FROM donations WHERE ${where} GROUP BY 1, 2 ORDER BY 1, 2`,
    params,
  );
}

/** Top donors by confirmed cash (anonymous donors are included for staff; they stay hidden publicly). */
async function byDonor(from?: string, to?: string) {
  const params: unknown[] = [];
  let where = `d.status = 'succeeded'`;
  if (from) where += ` AND d.created_at >= ($${params.push(from)}::date AT TIME ZONE 'Africa/Kigali')`;
  if (to) where += ` AND d.created_at < (($${params.push(to)}::date + 1) AT TIME ZONE 'Africa/Kigali')`;
  return dataSource.query(
    `SELECT coalesce(o.organization, o.name) AS key, d.currency, sum(d.amount_minor)::text AS total, count(*)::text AS count
     FROM donations d JOIN donors o ON o.id = d.donor_id WHERE ${where}
     GROUP BY 1, 2 ORDER BY sum(d.amount_minor) DESC LIMIT 20`,
    params,
  );
}

/** Per child: goal, direct gifts and allocations from the fund (USD cents; RWF converted at the shared rate). */
function byStudent() {
  return dataSource.query(
    `SELECT s.full_name AS key, s.goal_minor::text AS goal,
            coalesce((SELECT round(sum(CASE WHEN d.currency = 'USD' THEN d.amount_minor ELSE d.amount_minor * 100.0 / ${RWF_PER_USD} END))
                      FROM donations d WHERE d.student_id = s.id AND ${countedDonations("d")} AND d.currency IN ('RWF', 'USD')), 0)::text AS gifts,
            coalesce((SELECT round(sum(a.amount_minor * 100.0 / ${RWF_PER_USD})) FROM allocations a WHERE a.student_id = s.id), 0)::text AS allocated
     FROM students s ORDER BY s.full_name`,
  );
}

/** Confirmed cash per campaign since it started (all time, per currency): what campaign progress bars show. */
export function campaignTotals(): Promise<Row[]> {
  return dataSource.query(
    `SELECT campaign_slug AS key, currency, sum(amount_minor)::text AS total, count(*)::text AS count
     FROM donations WHERE ${countedCampaignGifts()} AND campaign_slug IS NOT NULL
     GROUP BY 1, 2 ORDER BY 1, 2`,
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
  const [byMonth, byMethod, byPurpose, byCampaign, totals, gifts, pending, donors, students, campaigns] = await Promise.all([
    grouped("to_char(created_at AT TIME ZONE 'Africa/Kigali', 'YYYY-MM')", from, to),
    grouped("method", from, to),
    grouped("purpose", from, to),
    grouped("campaign_slug", from, to),
    grouped("'all'", from, to),
    giftSummary(),
    dataSource.query(`SELECT count(*)::int AS count FROM donations WHERE status = 'pending'`),
    byDonor(from, to),
    byStudent(),
    campaignTotals(),
  ]);
  response.json({
    from: from ?? null,
    to: to ?? null,
    totals, byMonth, byMethod, byPurpose, byCampaign, gifts, pendingCount: pending[0].count,
    byDonor: donors, byStudent: students, campaignTotals: campaigns,
    // Sponsor metrics are a separate read of sponsorships and agreed amounts; cash totals above stay donation-only.
    sponsors: await sponsorMetrics(),
  });
});

/** In-kind gifts as a spreadsheet; estimated values are labelled as estimates, never as cash. */
adminReportRoutes.get("/gifts.csv", requirePermission("donations:read"), async (request, response) => {
  const user = currentUser(request);
  const rows: Record<string, unknown>[] = await dataSource.query(
    `SELECT g.reference, g.created_at, g.status, g.category, g.description, g.quantity, g.unit, g.received_quantity,
            coalesce((SELECT sum(quantity) FROM gift_distributions x WHERE x.gift_id = g.id), 0) AS distributed,
            g.estimated_value_minor, g.currency, coalesce(o.organization, o.name) AS donor, o.email
     FROM gifts g JOIN donors o ON o.id = g.donor_id ORDER BY g.created_at DESC`,
  );
  await audit({ userId: user.id, action: "export", entity: "gift", summary: `Exported ${rows.length} in-kind gifts` });
  const header = ["reference", "date", "status", "category", "description", "offered", "unit", "received", "distributed", "remaining", "estimated value (not cash)", "currency", "donor", "email"];
  const lines = rows.map((r) => [r.reference, new Date(r.created_at as string).toISOString(), r.status, r.category, r.description, r.quantity, r.unit, r.received_quantity, r.distributed, Number(r.received_quantity) - Number(r.distributed), r.estimated_value_minor, r.currency, r.donor, r.email]);
  response.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="cmp-in-kind-gifts.csv"' }).send(toCsv([header, ...lines]));
});
