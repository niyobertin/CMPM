import { donationStatuses, paymentMethods, type DonationStatus, type PaymentMethod } from "@cmp/shared/enums";
import type { SelectQueryBuilder } from "typeorm";
import { dataSource } from "../../data-source";
import { Donation } from "../../entities";

export type DonationFilters = { rejected?: boolean; sponsorship?: boolean; status?: DonationStatus; method?: PaymentMethod; campaign?: string; from?: string; to?: string; q?: string; includeTests: boolean };
export type DonationPage = { page: number; pageSize: number; oldestFirst: boolean; byAmount?: "ASC" | "DESC" };
export type DonationSummary = {
  /** Every donation matching the filters (not only the page shown). */
  count: number;
  received: { currency: string; totalMinor: number; count: number }[];
  /** Confirmed donations in any currency. */
  successful: number;
  pending: number;
  failed: number;
  /** Different donors behind the confirmed gifts. */
  donors: number;
  /** Confirmed test gifts (simulator, Stripe test key, sandboxes): listed with tests on, never counted above. */
  testSuccessful: number;
};

export const MAX_PAGE_SIZE = 200;
const isSlug = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9-]{1,120}$/.test(value);
const isDate = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
const positiveInt = (value: unknown, fallback: number) => (/^\d+$/.test(String(value)) && Number(value) > 0 ? Number(value) : fallback);

/** Reads list filters from a query string, ignoring anything invalid. */
export function donationFilters(query: Record<string, unknown>): DonationFilters {
  return {
    // "rejected" is a failed payment that staff turned down with a reason.
    status: query.status === "rejected" ? "failed" : donationStatuses.find((s) => s === query.status),
    rejected: query.status === "rejected" ? true : query.status === "failed" ? false : undefined,
    sponsorship: query.scope === "sponsorship" || undefined,
    method: paymentMethods.find((m) => m === query.method),
    campaign: isSlug(query.campaign) ? query.campaign : undefined,
    from: isDate(query.from) ? query.from : undefined,
    to: isDate(query.to) ? query.to : undefined,
    q: typeof query.q === "string" && query.q.trim() ? query.q.trim().slice(0, 80) : undefined,
    includeTests: query.tests === "1",
  };
}

/** Page number, size (50 by default, at most 200) and order from a query string. */
export function donationPage(query: Record<string, unknown>): DonationPage {
  return { page: positiveInt(query.page, 1), pageSize: Math.min(positiveInt(query.pageSize, 50), MAX_PAGE_SIZE), oldestFirst: query.sort === "oldest", byAmount: query.sort === "amount_desc" ? "DESC" : query.sort === "amount_asc" ? "ASC" : undefined };
}

/** Donations matching the filters (with their donor). Dates are whole days in Kigali time. */
function filtered(filters: DonationFilters): SelectQueryBuilder<Donation> {
  const query = dataSource.getRepository(Donation).createQueryBuilder("d").leftJoin("d.donor", "donor");
  if (filters.status) query.andWhere("d.status = :status", { status: filters.status });
  if (filters.rejected !== undefined) query.andWhere(`d.rejection_reason IS ${filters.rejected ? "NOT NULL" : "NULL"}`);
  if (filters.sponsorship) query.andWhere("(d.student_id IS NOT NULL OR d.sponsorship_id IS NOT NULL)");
  if (filters.method) query.andWhere("d.method = :method", { method: filters.method });
  if (filters.campaign) query.andWhere("d.campaign_slug = :campaign", { campaign: filters.campaign });
  if (filters.from) query.andWhere("d.created_at >= (:from::date AT TIME ZONE 'Africa/Kigali')", { from: filters.from });
  if (filters.to) query.andWhere("d.created_at < ((:to::date + 1) AT TIME ZONE 'Africa/Kigali')", { to: filters.to });
  if (filters.q) query.andWhere("(d.reference ILIKE :q OR donor.name ILIKE :q OR donor.email ILIKE :q OR donor.organization ILIKE :q OR d.student_id IN (SELECT id FROM students WHERE full_name ILIKE :q))", { q: `%${filters.q}%` });
  return query;
}

/** One page of donations, newest first unless asked otherwise. */
export function listDonations(filters: DonationFilters, page: DonationPage = { page: 1, pageSize: 300, oldestFirst: false }): Promise<Donation[]> {
  const query = filtered(filters).addSelect("donor");
  if (page.byAmount) query.orderBy("d.amountMinor", page.byAmount).addOrderBy("d.created_at", "DESC");
  else query.orderBy("d.created_at", page.oldestFirst ? "ASC" : "DESC");
  return query
    // Ties (same instant, e.g. imports) need a fixed order or rows could repeat across pages.
    .addOrderBy("d.id", page.oldestFirst ? "ASC" : "DESC")
    .skip((page.page - 1) * page.pageSize)
    .take(page.pageSize)
    .getMany();
}

/** Totals over every matching donation, computed by the database so they never depend on the page size. */
export async function summarizeDonations(filters: DonationFilters): Promise<DonationSummary> {
  const overviewFilters = { ...filters, status: undefined, rejected: undefined };
  const [matching, overview, received] = await Promise.all([
    filtered(filters).select("count(*)::int", "count").getRawOne<{ count: number }>(),
    filtered(overviewFilters)
      .select("count(*) FILTER (WHERE d.status = 'succeeded')::int", "successful")
      .addSelect("count(*) FILTER (WHERE d.status = 'pending')::int", "pending")
      .addSelect("count(*) FILTER (WHERE d.status IN ('failed', 'cancelled'))::int", "failed")
      .addSelect("count(DISTINCT d.donor_id) FILTER (WHERE d.status = 'succeeded')::int", "donors")
      .getRawOne<{ successful: number; pending: number; failed: number; donors: number }>(),
    filtered(overviewFilters)
      .andWhere("d.status = 'succeeded'")
      .select("d.currency", "currency")
      .addSelect("sum(d.amount_minor)::bigint::text", "totalMinor")
      .addSelect("count(*)::int", "count")
      .groupBy("d.currency")
      .getRawMany<{ currency: string; totalMinor: string; count: number }>(),
  ]);
  return {
    count: matching?.count ?? 0,
    successful: overview?.successful ?? 0,
    pending: overview?.pending ?? 0,
    failed: overview?.failed ?? 0,
    donors: overview?.donors ?? 0,
    // Test-mode gifts count like any other, so none are ever left out of the totals.
    testSuccessful: 0,
    received: received.map((row) => ({ currency: row.currency, totalMinor: Number(row.totalMinor), count: row.count })),
  };
}

/** Every matching donation, read a page at a time (for the CSV export). */
export async function allDonations(filters: DonationFilters): Promise<Donation[]> {
  const rows: Donation[] = [];
  for (let page = 1; ; page += 1) {
    const batch = await listDonations(filters, { page, pageSize: 1000, oldestFirst: false });
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}
