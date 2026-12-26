import { dataSource } from "../../data-source";

/** True when this email already supports the child: a confirmed gift or a live agreement. */
export async function alreadySupports(email: string, studentId: string): Promise<boolean> {
  const [{ found }] = await dataSource.query(
    `SELECT EXISTS (
       SELECT 1 FROM donors d WHERE lower(d.email) = lower($1) AND (
         EXISTS (SELECT 1 FROM donations x WHERE x.donor_id = d.id AND x.student_id = $2 AND x.status = 'succeeded')
         OR EXISTS (SELECT 1 FROM sponsorships s WHERE s.donor_id = d.id AND s.student_id = $2 AND s.status IN ('active', 'paused')))
     ) AS found`,
    [email, studentId],
  );
  return found;
}
