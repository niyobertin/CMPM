import { fundingStatus, type FundingStatus } from "@cmp/shared/sponsorship";
import { dataSource } from "../../data-source";

export type Funding = { received: number; donations: number; status: FundingStatus };

/** Simulator payments count only while the simulator is on (development), never in production. */
const countedDonations = () =>
  process.env.PAYMENTS_SIMULATOR === "1" ? "status = 'succeeded'" : "status = 'succeeded' AND is_test = false";

/**
 * Confirmed RWF received per student: direct gifts plus allocations from the general fund.
 * (Other currencies are reported in donations, not mixed in here.)
 */
export async function fundingByStudent(ids: string[]): Promise<Map<string, { received: number; donations: number }>> {
  if (ids.length === 0) return new Map();
  const rows: { student_id: string; received: string; donations: string }[] = await dataSource.query(
    `SELECT student_id, sum(amount)::text AS received, sum(gifts)::text AS donations FROM (
       SELECT student_id, amount_minor AS amount, 1 AS gifts FROM donations
       WHERE ${countedDonations()} AND currency = 'RWF' AND student_id = ANY($1)
       UNION ALL
       SELECT student_id, amount_minor, 0 FROM allocations WHERE student_id = ANY($1)
     ) AS money GROUP BY student_id`,
    [ids],
  );
  return new Map(rows.map((row) => [row.student_id, { received: Number(row.received), donations: Number(row.donations) }]));
}

/** RWF in the general fund that hasn't been allocated to a child yet. */
export async function availableFundRwf(): Promise<number> {
  const fund = (await generalFund()).find((row) => row.currency === "RWF")?.total ?? 0;
  const [{ allocated }] = await dataSource.query(`SELECT coalesce(sum(amount_minor), 0)::int AS allocated FROM allocations`);
  return fund - allocated;
}

export function withStatus(goal: number, sums?: { received: number; donations: number }): Funding {
  const received = sums?.received ?? 0;
  return { received, donations: sums?.donations ?? 0, status: fundingStatus(received, goal) };
}

/** The general sponsorship fund: student gifts not tied to one child. */
export async function generalFund(): Promise<{ currency: string; total: number; donations: number }[]> {
  const rows: { currency: string; total: string; donations: string }[] = await dataSource.query(
    `SELECT currency, sum(amount_minor)::text AS total, count(*)::text AS donations
     FROM donations WHERE ${countedDonations()} AND purpose = 'student' AND student_id IS NULL GROUP BY currency`,
  );
  return rows.map((row) => ({ currency: row.currency, total: Number(row.total), donations: Number(row.donations) }));
}
