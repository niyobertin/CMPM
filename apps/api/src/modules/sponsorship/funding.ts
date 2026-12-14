import { fundingStatus, RWF_PER_USD, type FundingStatus } from "@cmp/shared/sponsorship";
import { dataSource } from "../../data-source";

export type Funding = { received: number; donations: number; status: FundingStatus };

/** COUNT_TEST_GIFTS=1 is a deliberate switch while the site is still being tested. Never leave it on in production. */
export const countsTestGifts = () => process.env.COUNT_TEST_GIFTS === "1";

/** Campaign progress: confirmed gifts, test gifts only when COUNT_TEST_GIFTS=1. */
export const countedCampaignGifts = () => (countsTestGifts() ? "status = 'succeeded'" : "status = 'succeeded' AND is_test = false");

/** Child funding: test payments also count while the simulator is on (development). */
export const countedDonations = (alias = "") => {
  const col = alias ? `${alias}.` : "";
  return process.env.PAYMENTS_SIMULATOR === "1" || countsTestGifts()
    ? `${col}status = 'succeeded'`
    : `${col}status = 'succeeded' AND ${col}is_test = false`;
};

/**
 * Confirmed money received per student, in USD cents: direct gifts (USD as-is, RWF converted)
 * plus allocations from the general fund (RWF, converted).
 */
export async function fundingByStudent(ids: string[]): Promise<Map<string, { received: number; donations: number }>> {
  if (ids.length === 0) return new Map();
  const rows: { student_id: string; received: string; donations: string }[] = await dataSource.query(
    `SELECT student_id, sum(amount)::text AS received, sum(gifts)::text AS donations FROM (
       SELECT student_id,
         CASE WHEN currency = 'USD' THEN amount_minor ELSE round(amount_minor * 100.0 / $2::numeric) END AS amount,
         1 AS gifts
       FROM donations
       WHERE ${countedDonations()} AND currency IN ('RWF', 'USD') AND student_id = ANY($1)
       UNION ALL
       SELECT student_id, round(amount_minor * 100.0 / $2::numeric), 0 FROM allocations WHERE student_id = ANY($1)
     ) AS money GROUP BY student_id`,
    [ids, RWF_PER_USD],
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
