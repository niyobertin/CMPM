import { dataSource } from "../../data-source";
import { SponsorAccount } from "../../entities";
import { badRequest, notFound } from "../../lib/http";
import { ensureSponsorDonor } from "./sponsor-profile.service";
import { readSettings } from "../settings/settings.routes";

export type MoneyTotal = { currency: string; amountMinor: number };
export type SponsorStatus = "active" | "pending" | "inactive" | "archived";
export type AccountType = "registered" | "guest";

export type SponsorRow = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  locale: string;
  organization: string | null;
  notes: string | null;
  type: string;
  createdAt: string;
  archivedAt: string | null;
  accountId: string | null;
  accountType: AccountType;
  status: SponsorStatus;
  verified: boolean;
  google: boolean;
  accountActive: boolean;
  lastLoginAt: string | null;
  accountCreatedAt: string | null;
  /** Distinct children supported (confirmed gift or live agreement). */
  children: number;
  activeChildren: number;
  childGifts: number;
  gifts: number;
  lastGiftAt: string | null;
  given: MoneyTotal[];
  monthlyPledges: MoneyTotal[];
  pendingAttempts: number;
  lastAttemptAt: string | null;
  activeSponsorships: number;
  pendingSponsorships: number;
};

export type SponsorStats = { total: number; registered: number; guest: number; active: number };

const money = (value: unknown): MoneyTotal[] => {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => ({ currency: String((item as { currency?: unknown }).currency ?? "USD"), amountMinor: Number((item as { amountMinor?: unknown }).amountMinor ?? 0) }))
    .filter((item) => item.amountMinor > 0 || item.currency === "USD");
};

/**
 * Makes sure every portal account has its donor/sponsor profile. Idempotent and safe to call on reads:
 * accounts inserted before the migration or directly in tests become visible in the unified list.
 */
export async function syncSponsorProfiles(): Promise<void> {
  const missing: SponsorAccount[] = await dataSource.query(
    `SELECT a.* FROM sponsor_accounts a
     WHERE NOT EXISTS (SELECT 1 FROM donors d WHERE d.sponsor_account_id = a.id)`,
  );
  for (const account of missing) await ensureSponsorDonor(account);
}

const SPONSORS_SQL = `
  SELECT d.id, d.name, d.email, d.phone, d.country, d.locale, d.organization, d.notes, d.type,
         d.created_at, d.archived_at,
         a.id AS account_id, a.email AS account_email, a.name AS account_name, a.email_verified_at, a.google_id, a.last_login_at, a.created_at AS account_created_at,
         coalesce(a.active, true) AS account_active, a.archived_at AS account_archived_at,
         coalesce(g.gifts, 0)::int AS gifts, g.last_gift_at, coalesce(g.pending_attempts, 0)::int AS pending_attempts, g.last_attempt_at,
         coalesce(ch.children, 0)::int AS children,
         coalesce(ch.active_children, 0)::int AS active_children,
         coalesce(ch.child_gifts, 0)::int AS child_gifts,
         coalesce(given.given, '[]'::json) AS given,
         coalesce(sp.monthly, '[]'::json) AS monthly_pledges,
         coalesce(sp.active_count, 0)::int AS active_sponsorships,
         coalesce(sp.pending_count, 0)::int AS pending_sponsorships
  FROM donors d
  LEFT JOIN sponsor_accounts a ON a.id = d.sponsor_account_id
  LEFT JOIN (
    SELECT donor_id,
           count(*) FILTER (WHERE status = 'succeeded')::int AS gifts,
           max(created_at) FILTER (WHERE status = 'succeeded') AS last_gift_at,
           count(*) FILTER (WHERE status = 'pending')::int AS pending_attempts,
           max(created_at) FILTER (WHERE status = 'pending') AS last_attempt_at
    FROM donations GROUP BY donor_id
  ) g ON g.donor_id = d.id
  LEFT JOIN (
    SELECT donor_id, count(DISTINCT student_id)::int AS children,
           count(DISTINCT student_id) FILTER (WHERE active)::int AS active_children,
           count(DISTINCT student_id) FILTER (WHERE succeeded_child)::int AS child_gifts
    FROM (
      SELECT d2.donor_id, d2.student_id,
             bool_or(d2.status = 'succeeded') AS succeeded_child,
             bool_or(d2.status = 'succeeded' OR EXISTS (
               SELECT 1 FROM sponsorships s2 WHERE s2.donor_id = d2.donor_id AND s2.student_id = d2.student_id AND s2.status = 'active'
             )) AS active
      FROM donations d2 WHERE d2.student_id IS NOT NULL GROUP BY d2.donor_id, d2.student_id
      UNION
      SELECT s3.donor_id, s3.student_id, s3.status = 'active' AS succeeded_child, s3.status IN ('active', 'paused') AS active
      FROM sponsorships s3
    ) cc GROUP BY donor_id
  ) ch ON ch.donor_id = d.id
  LEFT JOIN (
    SELECT donor_id, json_agg(json_build_object('currency', currency, 'amountMinor', total) ORDER BY currency) AS given
    FROM (SELECT donor_id, currency, sum(amount_minor)::int AS total FROM donations WHERE status = 'succeeded' GROUP BY 1, 2) x
    GROUP BY donor_id
  ) given ON given.donor_id = d.id
  LEFT JOIN (
    SELECT s.donor_id,
           count(*) FILTER (WHERE s.status = 'active')::int AS active_count,
           count(*) FILTER (WHERE s.status = 'pending')::int AS pending_count,
           (SELECT coalesce(json_agg(json_build_object('currency', c.currency, 'amountMinor', c.total) ORDER BY c.currency), '[]'::json)
            FROM (SELECT currency, sum(amount_minor)::int AS total FROM sponsorships m
                  WHERE m.donor_id = s.donor_id AND m.status IN ('pending', 'active', 'paused') AND m.frequency = 'monthly'
                  GROUP BY currency) c) AS monthly
    FROM sponsorships s GROUP BY s.donor_id
  ) sp ON sp.donor_id = d.id
  WHERE (d.is_sponsor = true OR d.sponsor_account_id IS NOT NULL
     OR EXISTS (SELECT 1 FROM donations sd WHERE sd.donor_id = d.id AND sd.student_id IS NOT NULL)
     OR EXISTS (SELECT 1 FROM sponsorships ss WHERE ss.donor_id = d.id))
`;

type RawRow = Record<string, any>;

function sponsorStatus(row: RawRow): SponsorStatus {
  if (row.archived_at || row.account_archived_at) return "archived";
  if (Number(row.active_sponsorships) > 0 || Number(row.child_gifts) > 0) return "active";
  if (Number(row.pending_sponsorships) > 0 || Number(row.pending_attempts) > 0) return "pending";
  return "inactive";
}

function mapRow(row: RawRow): SponsorRow {
  return {
    id: row.id,
    name: row.name || row.account_name || row.email || "Unnamed sponsor",
    email: row.email ?? row.account_email ?? null,
    phone: row.phone ?? null,
    country: row.country ?? null,
    locale: row.locale || "en",
    organization: row.organization ?? null,
    notes: row.notes ?? null,
    type: row.type || "individual",
    createdAt: row.created_at,
    archivedAt: row.archived_at ?? null,
    accountId: row.account_id ?? null,
    accountType: row.account_id ? "registered" : "guest",
    status: sponsorStatus(row),
    verified: Boolean(row.email_verified_at),
    google: Boolean(row.google_id),
    accountActive: Boolean(row.account_active) && !row.account_archived_at,
    lastLoginAt: row.last_login_at ?? null,
    accountCreatedAt: row.account_created_at ?? null,
    children: Number(row.children ?? 0),
    activeChildren: Number(row.active_children ?? 0),
    childGifts: Number(row.child_gifts ?? 0),
    gifts: Number(row.gifts ?? 0),
    lastGiftAt: row.last_gift_at ?? null,
    given: money(row.given),
    monthlyPledges: money(row.monthly_pledges),
    pendingAttempts: Number(row.pending_attempts ?? 0),
    lastAttemptAt: row.last_attempt_at ?? null,
    activeSponsorships: Number(row.active_sponsorships ?? 0),
    pendingSponsorships: Number(row.pending_sponsorships ?? 0),
  };
}

export async function allSponsorRows(): Promise<SponsorRow[]> {
  await syncSponsorProfiles();
  const rows: RawRow[] = await dataSource.query(SPONSORS_SQL);
  return rows.map(mapRow).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export type SponsorFilters = {
  q?: string;
  type?: "all" | "registered" | "guest";
  status?: "all" | SponsorStatus;
  sort?: string;
  page?: number;
  pageSize?: number;
};

export type SponsorListResult = {
  sponsors: SponsorRow[];
  total: number;
  page: number;
  pageSize: number;
  stats: SponsorStats;
};

export function sponsorStats(rows: SponsorRow[]): SponsorStats {
  return {
    total: rows.length,
    registered: rows.filter((row) => row.accountType === "registered").length,
    guest: rows.filter((row) => row.accountType === "guest").length,
    active: rows.filter((row) => row.status === "active").length,
  };
}

const positiveInt = (value: unknown, fallback: number) => (/^\d+$/.test(String(value)) && Number(value) > 0 ? Number(value) : fallback);

export function readSponsorFilters(query: Record<string, unknown>): SponsorFilters {
  const type = query.type === "registered" || query.type === "guest" ? query.type : "all";
  const statuses = ["active", "pending", "inactive", "archived"] as const;
  const status = statuses.find((value) => value === query.status) ?? "all";
  return {
    q: typeof query.q === "string" && query.q.trim() ? query.q.trim().slice(0, 100) : undefined,
    type,
    status,
    sort: typeof query.sort === "string" ? query.sort : "newest",
    page: positiveInt(query.page, 1),
    pageSize: Math.min(positiveInt(query.pageSize, 20), 200),
  };
}

function filteredSponsors(rows: SponsorRow[], filters: SponsorFilters): SponsorRow[] {
  const q = filters.q?.toLowerCase();
  let result = rows.filter((row) => {
    if (filters.type === "registered" && row.accountType !== "registered") return false;
    if (filters.type === "guest" && row.accountType !== "guest") return false;
    if (filters.status && filters.status !== "all" && row.status !== filters.status) return false;
    if (!q) return true;
    return [row.name, row.email, row.phone, row.organization, row.country, row.notes].some((value) => (value ?? "").toLowerCase().includes(q));
  });
  const time = (value: string | null) => (value ? new Date(value).getTime() : 0);
  const givenUsd = (row: SponsorRow) => row.given.reduce((total, item) => total + item.amountMinor, 0);
  if (filters.sort === "oldest") result = result.sort((a, b) => time(a.createdAt) - time(b.createdAt));
  else if (filters.sort === "name") result = result.sort((a, b) => a.name.localeCompare(b.name));
  else if (filters.sort === "last_gift") result = result.sort((a, b) => time(b.lastGiftAt) - time(a.lastGiftAt));
  else if (filters.sort === "given") result = result.sort((a, b) => givenUsd(b) - givenUsd(a));
  else result = result.sort((a, b) => time(b.createdAt) - time(a.createdAt));
  return result;
}

export async function exportSponsors(filters: SponsorFilters): Promise<SponsorRow[]> {
  return filteredSponsors(await allSponsorRows(), filters);
}

export async function listSponsors(filters: SponsorFilters): Promise<SponsorListResult> {
  const rows = await allSponsorRows();
  const filtered = filteredSponsors(rows, filters);
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  return {
    sponsors: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length,
    page,
    pageSize,
    stats: sponsorStats(rows),
  };
}

export async function sponsorById(id: string): Promise<SponsorRow> {
  await syncSponsorProfiles();
  const rows: RawRow[] = await dataSource.query(`${SPONSORS_SQL} AND (d.id::text = $1 OR a.id::text = $1)`, [id]);
  const row = rows.map(mapRow)[0];
  if (!row) throw notFound("Sponsor not found");
  return row;
}

export type SponsorshipPaymentStatus = "paid" | "due" | "overdue" | "past_due" | "pending" | "failed" | "none";

export type SponsorshipRow = {
  id: string;
  reference: string;
  sponsor: { id: string; name: string; email: string | null; accountType: AccountType; accountId: string | null };
  child: { id: string; fullName: string; code: string; school: string; className: string; photoUrl: string | null };
  amountMinor: number;
  currency: string;
  frequency: string;
  status: string;
  startedAt: string | null;
  nextPaymentAt: string | null;
  lastPaymentAt: string | null;
  lastReminderAt: string | null;
  notes: string | null;
  createdAt: string;
  paymentStatus: SponsorshipPaymentStatus;
  paid: MoneyTotal[];
  pendingAttempts: number;
  failedAttempts: number;
  lastAttemptAt: string | null;
};

const SPONSORSHIPS_SQL = `
  SELECT s.id, s.reference, s.donor_id, s.student_id, s.amount_minor, s.currency, s.frequency, s.status,
         s.started_at, s.next_payment_at, s.last_payment_at, s.last_reminder_at, s.notes, s.created_at,
         d.name AS sponsor_name, d.email AS sponsor_email, d.sponsor_account_id,
         st.full_name AS child_name, st.code AS child_code, st.school AS child_school, st.class_name AS child_class, st.photo_url AS child_photo,
         coalesce(pay.paid, '[]'::json) AS paid,
         coalesce(pay.pending_attempts, 0)::int AS pending_attempts,
         coalesce(pay.failed_attempts, 0)::int AS failed_attempts,
         pay.last_attempt_at
  FROM sponsorships s
  JOIN donors d ON d.id = s.donor_id
  JOIN students st ON st.id = s.student_id
  LEFT JOIN (
    SELECT sponsorship_id,
           json_agg(json_build_object('currency', currency, 'amountMinor', total) ORDER BY currency) AS paid,
           sum(pending_attempts)::int AS pending_attempts,
           sum(failed_attempts)::int AS failed_attempts,
           max(last_attempt_at) AS last_attempt_at
    FROM (
      SELECT dn.sponsorship_id, dn.currency,
             sum(dn.amount_minor) FILTER (WHERE dn.status = 'succeeded')::int AS total,
             count(*) FILTER (WHERE dn.status = 'pending') AS pending_attempts,
             count(*) FILTER (WHERE dn.status = 'failed') AS failed_attempts,
             max(dn.created_at) AS last_attempt_at
      FROM donations dn WHERE dn.sponsorship_id IS NOT NULL GROUP BY dn.sponsorship_id, dn.currency
    ) p GROUP BY sponsorship_id
  ) pay ON pay.sponsorship_id = s.id
`;

const DAY = 86_400_000;

/** Late payments are "overdue" at first, then "past due" once later than the limit set in Settings. */
function lateness(nextPaymentAt: string, pastDueAfterDays: number): "overdue" | "past_due" {
  return Date.now() - new Date(nextPaymentAt).getTime() > pastDueAfterDays * DAY ? "past_due" : "overdue";
}

function paymentStatusFor(row: RawRow, pastDueAfterDays: number): SponsorshipPaymentStatus {
  const pendingAttempts = Number(row.pending_attempts ?? 0);
  const failedAttempts = Number(row.failed_attempts ?? 0);
  const paid = money(row.paid);
  const hasPaid = paid.some((item) => item.amountMinor > 0);
  if (pendingAttempts > 0) return "pending";
  if (!hasPaid) {
    if (row.status === "pending") return failedAttempts > 0 ? "failed" : "none";
    if (row.status !== "active") return "none";
    if (row.next_payment_at && new Date(row.next_payment_at).getTime() < Date.now()) return lateness(row.next_payment_at, pastDueAfterDays);
    if (row.next_payment_at) return "due";
    return failedAttempts > 0 ? "failed" : "none";
  }
  if (row.status === "active" && row.next_payment_at && new Date(row.next_payment_at).getTime() < Date.now()) return lateness(row.next_payment_at, pastDueAfterDays);
  if (row.status === "active" && row.next_payment_at && new Date(row.next_payment_at).getTime() - Date.now() <= 7 * 86_400_000) return "due";
  return "paid";
}

function mapSponsorship(row: RawRow, pastDueAfterDays: number): SponsorshipRow {
  return {
    id: row.id,
    reference: row.reference,
    sponsor: {
      id: row.donor_id,
      name: row.sponsor_name,
      email: row.sponsor_email,
      accountType: row.sponsor_account_id ? "registered" : "guest",
      accountId: row.sponsor_account_id ?? null,
    },
    child: {
      id: row.student_id,
      fullName: row.child_name,
      code: row.child_code,
      school: row.child_school,
      className: row.child_class,
      photoUrl: row.child_photo ?? null,
    },
    amountMinor: Number(row.amount_minor),
    currency: row.currency,
    frequency: row.frequency,
    status: row.status,
    startedAt: row.started_at ?? null,
    nextPaymentAt: row.next_payment_at ?? null,
    lastPaymentAt: row.last_payment_at ?? null,
    lastReminderAt: row.last_reminder_at ?? null,
    notes: row.notes ?? null,
    createdAt: row.created_at,
    paymentStatus: paymentStatusFor(row, pastDueAfterDays),
    paid: money(row.paid),
    pendingAttempts: Number(row.pending_attempts ?? 0),
    failedAttempts: Number(row.failed_attempts ?? 0),
    lastAttemptAt: row.last_attempt_at ?? null,
  };
}

export type SponsorshipStats = {
  total: number;
  active: number;
  pending: number;
  overdue: number;
  pastDue: number;
  monthlyByCurrency: MoneyTotal[];
  paidByCurrency: MoneyTotal[];
};

export function sponsorshipStats(rows: SponsorshipRow[]): SponsorshipStats {
  const monthly = new Map<string, number>();
  const paid = new Map<string, number>();
  for (const row of rows) {
    if (row.status === "active" && row.frequency === "monthly") monthly.set(row.currency, (monthly.get(row.currency) ?? 0) + row.amountMinor);
    for (const item of row.paid) paid.set(item.currency, (paid.get(item.currency) ?? 0) + item.amountMinor);
  }
  const toList = (map: Map<string, number>): MoneyTotal[] => [...map].map(([currency, amountMinor]) => ({ currency, amountMinor })).sort((a, b) => a.currency.localeCompare(b.currency));
  return {
    total: rows.length,
    active: rows.filter((row) => row.status === "active").length,
    pending: rows.filter((row) => row.status === "pending").length,
    overdue: rows.filter((row) => row.paymentStatus === "overdue").length,
    pastDue: rows.filter((row) => row.paymentStatus === "past_due").length,
    monthlyByCurrency: toList(monthly),
    paidByCurrency: toList(paid),
  };
}

export type SponsorshipFilters = {
  q?: string;
  status?: string;
  frequency?: string;
  currency?: string;
  paymentStatus?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
};

export function readSponsorshipFilters(query: Record<string, unknown>): SponsorshipFilters {
  const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim().slice(0, 100) : undefined);
  return {
    q: text(query.q),
    status: text(query.status),
    frequency: text(query.frequency),
    currency: text(query.currency),
    paymentStatus: text(query.paymentStatus),
    sort: text(query.sort) ?? "newest",
    page: positiveInt(query.page, 1),
    pageSize: Math.min(positiveInt(query.pageSize, 20), 200),
  };
}

async function allSponsorshipRows(): Promise<SponsorshipRow[]> {
  const { pastDueAfterDays } = (await readSettings()).sponsorship;
  await syncSponsorProfiles();
  const rows: RawRow[] = await dataSource.query(SPONSORSHIPS_SQL);
  return rows.map((row) => mapSponsorship(row, pastDueAfterDays)).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

function filteredSponsorships(rows: SponsorshipRow[], filters: SponsorshipFilters): SponsorshipRow[] {
  const q = filters.q?.toLowerCase();
  let result = rows.filter((row) => {
    if (filters.status && filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.frequency && filters.frequency !== "all" && row.frequency !== filters.frequency) return false;
    if (filters.currency && filters.currency !== "all" && row.currency !== filters.currency) return false;
    if (filters.paymentStatus && filters.paymentStatus !== "all" && row.paymentStatus !== filters.paymentStatus) return false;
    if (!q) return true;
    return [row.reference, row.sponsor.name, row.sponsor.email, row.child.fullName, row.child.code, row.child.school].some((value) => (value ?? "").toLowerCase().includes(q));
  });
  const time = (value: string | null) => (value ? new Date(value).getTime() : 0);
  if (filters.sort === "oldest") result = result.sort((a, b) => time(a.createdAt) - time(b.createdAt));
  else if (filters.sort === "next_payment") result = result.sort((a, b) => time(a.nextPaymentAt) - time(b.nextPaymentAt));
  else if (filters.sort === "child") result = result.sort((a, b) => a.child.fullName.localeCompare(b.child.fullName));
  else if (filters.sort === "sponsor") result = result.sort((a, b) => a.sponsor.name.localeCompare(b.sponsor.name));
  else result = result.sort((a, b) => time(b.createdAt) - time(a.createdAt));
  return result;
}

export async function listSponsorships(filters: SponsorshipFilters) {
  const rows = await allSponsorshipRows();
  const filtered = filteredSponsorships(rows, filters);
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 20;
  return {
    sponsorships: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length,
    page,
    pageSize,
    stats: sponsorshipStats(rows),
  };
}

export async function allSponsorships(filters: SponsorshipFilters): Promise<SponsorshipRow[]> {
  return filteredSponsorships(await allSponsorshipRows(), filters);
}

export async function sponsorshipById(id: string): Promise<SponsorshipRow> {
  const row = (await allSponsorshipRows()).find((item) => item.id === id);
  if (!row) throw notFound("Sponsorship not found");
  return row;
}

function startOfMonth(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

/** Outstanding = active monthly agreements with no confirmed gift in the current month (per currency). */
function outstandingFor(rows: SponsorshipRow[], now = new Date()): MoneyTotal[] {
  const since = startOfMonth(now);
  const totals = new Map<string, number>();
  for (const row of rows) {
    if (row.status !== "active" || row.frequency !== "monthly") continue;
    if (row.lastPaymentAt && new Date(row.lastPaymentAt) >= since) continue;
    totals.set(row.currency, (totals.get(row.currency) ?? 0) + row.amountMinor);
  }
  return [...totals].map(([currency, amountMinor]) => ({ currency, amountMinor })).sort((a, b) => a.currency.localeCompare(b.currency));
}

export async function sponsorDetail(id: string) {
  const sponsor = await sponsorById(id);
  const allRows = await allSponsorshipRows();
  const sponsorshipRows: SponsorshipRow[] = allRows.filter((row) => row.sponsor.id === sponsor.id);
  const paymentRows: RawRow[] = await dataSource.query(
    `SELECT dn.id, dn.reference, dn.amount_minor, dn.currency, dn.frequency, dn.method, dn.status, dn.receipt_number,
            dn.confirmed_at, dn.created_at, dn.sponsorship_id, st.full_name AS child_name, st.code AS child_code
     FROM donations dn LEFT JOIN students st ON st.id = dn.student_id
     WHERE dn.donor_id = $1 ORDER BY dn.created_at DESC LIMIT 200`,
    [sponsor.id],
  );
  const letterRows: RawRow[] = await dataSource.query(
    `SELECT l.id, l.subject, l.body, l.status, l.locale, l.created_at, l.delivered_at, st.full_name AS child_name, st.code AS child_code
     FROM child_messages l JOIN students st ON st.id = l.student_id
     WHERE l.donor_id = $1 ORDER BY l.created_at DESC LIMIT 100`,
    [sponsor.id],
  );
  const auditRows: RawRow[] = await dataSource.query(
    `SELECT id, action, entity, entity_id, summary, created_at FROM audit_logs
     WHERE (entity = 'sponsor' AND entity_id = $1) OR (entity = 'sponsorship' AND entity_id = ANY($2::text[]))
     ORDER BY created_at DESC LIMIT 100`,
    [sponsor.id, sponsorshipRows.map((row) => row.id)],
  );
  const eventRows: RawRow[] = await dataSource.query(
    `SELECT e.created_at, e.status, e.source, e.note, dn.reference, dst.full_name AS child_name
     FROM donation_events e JOIN donations dn ON dn.id = e.donation_id LEFT JOIN students dst ON dst.id = dn.student_id
     WHERE dn.donor_id = $1 ORDER BY e.created_at DESC LIMIT 100`,
    [sponsor.id],
  );

  const childrenMap = new Map<string, SponsorshipRow["child"] & { amountMinor: number; currency: string; frequency: string; status: string }>();
  for (const row of sponsorshipRows) {
    if (!childrenMap.has(row.child.id)) childrenMap.set(row.child.id, { ...row.child, amountMinor: row.amountMinor, currency: row.currency, frequency: row.frequency, status: row.status });
  }
  const activity = [
    ...auditRows.map((row: RawRow) => ({ id: `audit-${row.id}`, kind: "audit", title: row.summary, detail: `${row.action} · ${row.entity}`, createdAt: row.created_at })),
    ...sponsorshipRows.map((row) => ({ id: `sponsorship-${row.id}`, kind: "sponsorship", title: `Sponsorship ${row.reference} created for ${row.child.fullName}`, detail: `${row.currency} ${(row.amountMinor / (row.currency === "RWF" ? 1 : 100)).toFixed(row.currency === "RWF" ? 0 : 2)} · ${row.frequency}`, createdAt: row.createdAt })),
    ...eventRows.map((row: RawRow, index: number) => ({ id: `event-${index}-${row.created_at}`, kind: "donation", title: `${row.reference} marked ${row.status}${row.child_name ? ` for ${row.child_name}` : ""}`, detail: row.note ?? row.source, createdAt: row.created_at })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 100);

  return {
    sponsor,
    summary: {
      activeChildren: sponsor.activeChildren || sponsor.children,
      monthlyPledges: sponsor.monthlyPledges,
      totalPaid: sponsor.given,
      outstanding: outstandingFor(sponsorshipRows),
    },
    sponsorships: sponsorshipRows,
    children: [...childrenMap.values()],
    payments: paymentRows.map((row: RawRow) => ({
      id: row.id,
      reference: row.reference,
      amountMinor: Number(row.amount_minor),
      currency: row.currency,
      frequency: row.frequency,
      method: row.method,
      status: row.status,
      receiptNumber: row.receipt_number,
      confirmedAt: row.confirmed_at,
      createdAt: row.created_at,
      sponsorshipId: row.sponsorship_id,
      childName: row.child_name ?? null,
      childCode: row.child_code ?? null,
    })),
    letters: letterRows.map((row: RawRow) => ({
      id: row.id,
      subject: row.subject,
      body: row.body,
      status: row.status,
      locale: row.locale,
      createdAt: row.created_at,
      deliveredAt: row.delivered_at,
      childName: row.child_name,
      childCode: row.child_code,
    })),
    activity,
  };
}

/** Sponsor and sponsorship figures for the dashboard and reports (never added to donation totals). */
export async function sponsorMetrics() {
  const [sponsors, sponsorships] = await Promise.all([allSponsorRows(), allSponsorshipRows()]);
  const stats = sponsorStats(sponsors);
  return {
    sponsors: stats,
    sponsorships: sponsorshipStats(sponsorships),
    /** Confirmed sponsorship gifts are already included once in donation totals; this is a separate breakdown. */
    sponsorshipGifts: {
      byCurrency: sponsorships.reduce<MoneyTotal[]>((list, row) => {
        for (const item of row.paid) {
          const found = list.find((entry) => entry.currency === item.currency);
          if (found) found.amountMinor += item.amountMinor;
          else list.push({ ...item });
        }
        return list;
      }, []).sort((a, b) => a.currency.localeCompare(b.currency)),
    },
  };
}

/** Throws a friendly 400 when an email is already used by another sponsor profile or account. */
export async function assertEmailAvailable(email: string | null, exceptDonorId?: string): Promise<void> {
  if (!email) return;
  const existingDonor = await dataSource.query(
    `SELECT id FROM donors WHERE lower(email) = lower($1) AND id::text <> coalesce($2, '') LIMIT 1`,
    [email, exceptDonorId ?? ""],
  );
  if (existingDonor.length) throw badRequest("A sponsor with this email already exists.", { email: "This email is already used by another sponsor." });
  const existingAccount = await dataSource.query(
    `SELECT a.id FROM sponsor_accounts a JOIN donors d ON d.sponsor_account_id = a.id WHERE lower(a.email) = lower($1) AND d.id::text <> coalesce($2, '') LIMIT 1`,
    [email, exceptDonorId ?? ""],
  );
  if (existingAccount.length) throw badRequest("A sponsor account with this email already exists.", { email: "This email is already used by another sponsor account." });
}
