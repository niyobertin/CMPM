import { fundingStatus, type FundingStatus } from "@cmp/shared/sponsorship";
import { dataSource } from "../../data-source";

export type Funding = { received: number; donations: number; status: FundingStatus };

/** Simulator payments count only while the simulator is on (development), never in production. */
const countedDonations = () =>
  process.env.PAYMENTS_SIMULATOR === "1" ? "status = 'succeeded'" : "status = 'succeeded' AND is_test = false";

/** Confirmed RWF received per student (other currencies are reported in donations, not mixed in here). */
export async function fundingByStudent(ids: string[]): Promise<Map<string, { received: number; donations: number }>> {
  if (ids.length === 0) return new Map();
  const rows: { student_id: string; received: string; donations: string }[] = await dataSource.query(
    `SELECT student_id, coalesce(sum(amount_minor), 0)::text AS received, count(*)::text AS donations
     FROM donations WHERE ${countedDonations()} AND currency = 'RWF' AND student_id = ANY($1) GROUP BY student_id`,
    [ids],
  );
  return new Map(rows.map((row) => [row.student_id, { received: Number(row.received), donations: Number(row.donations) }]));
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
