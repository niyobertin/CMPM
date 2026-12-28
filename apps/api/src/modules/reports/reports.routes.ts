import { Router } from "express";
import { audit } from "../../auth/audit";
import { currentUser, requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { confirmed, filtersFrom, type Filters } from "./filters";
import { readTable, reportTables, type ReportViewId } from "./tables";
import { HttpError } from "../../lib/http";
import { toCsv } from "@cmp/shared/csv";
import { countedCampaignGifts } from "../sponsorship/funding";
import { sponsorMetrics } from "../sponsorship/admin-sponsors.service";

type Row = { key: string | null; currency: string; total: string; count: string };

/** Confirmed cash grouped by one column, per currency (never mixed). Estimated gift values are reported separately. */
function grouped(expression: string, filters: Filters): Promise<Row[]> {
  const { where, params } = confirmed(filters);
  return dataSource.query(
    `SELECT ${expression} AS key, d.currency, sum(d.amount_minor)::text AS total, count(*)::text AS count
     FROM donations d WHERE ${where} GROUP BY 1, 2 ORDER BY 1, 2`,
    params,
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

/** How many different donors are behind the filtered gifts. */
function countDonors(filters: Filters): Promise<{ count: number }[]> {
  const { where, params } = confirmed(filters);
  return dataSource.query(`SELECT count(DISTINCT d.donor_id)::int AS count FROM donations d WHERE ${where}`, params);
}

function giftSummary() {
  return dataSource.query(
    `SELECT status AS key, count(*)::text AS count, coalesce(sum(estimated_value_minor), 0)::text AS estimated,
            coalesce(sum(received_quantity), 0)::text AS received
     FROM gifts GROUP BY 1 ORDER BY 1`,
  );
}

export const adminReportRoutes = Router();

/** One page of a report table; `?all=1` with `?export=1` gives every matching row and records the download. */
adminReportRoutes.get("/reports/table", requirePermission("donations:read"), async (request, response) => {
  const { view, q, status, page, pageSize, all, export: exporting } = request.query;
  if (typeof view !== "string" || !Object.hasOwn(reportTables, view)) throw new HttpError(404, "Unknown report.");
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim().slice(0, 80) : undefined);
  const number = (value: unknown, fallback: number) => (Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : fallback);
  if (exporting) await audit({ userId: currentUser(request).id, action: "export", entity: "report", summary: `Exported the ${view} report` });
  response.json(await readTable(view as ReportViewId, {
    filters: filtersFrom(request.query), q: text(q), status: text(status),
    page: number(page, 1), pageSize: Math.min(number(pageSize, 20), 100), all: all === "1" && Boolean(exporting),
  }));
});

adminReportRoutes.get("/reports", requirePermission("donations:read"), async (request, response) => {
  const filters = filtersFrom(request.query);
  const [byMonth, byMethod, byPurpose, byCampaign, totals, gifts, pending, donors, campaigns] = await Promise.all([
    grouped("to_char(d.created_at AT TIME ZONE 'Africa/Kigali', 'YYYY-MM')", filters),
    grouped("d.method", filters),
    grouped("d.purpose", filters),
    grouped("d.campaign_slug", filters),
    grouped("'all'", filters),
    giftSummary(),
    dataSource.query(`SELECT count(*)::int AS count FROM donations WHERE status = 'pending'`),
    countDonors(filters),
    campaignTotals(),
  ]);
  response.json({
    from: filters.from ?? null,
    to: filters.to ?? null,
    totals, byMonth, byMethod, byPurpose, byCampaign, gifts, pendingCount: pending[0].count,
    donorCount: donors[0].count, campaignTotals: campaigns,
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
