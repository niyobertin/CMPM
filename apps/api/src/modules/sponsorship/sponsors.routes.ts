import { Router } from "express";
import { requirePermission } from "../../auth/middleware";
import { dataSource } from "../../data-source";
import { countedDonations } from "./funding";

type SponsorRow = {
  id: string;
  name: string;
  email: string;
  locale: string;
  verified: boolean;
  google: boolean;
  created_at: Date;
  last_login_at: Date | null;
  children: string;
  gifts: string;
  last_gift_at: Date | null;
  given: { currency: string; amountMinor: number }[];
};

/**
 * Every sponsor portal account with what it has given (confirmed, real gifts only, matched by email)
 * and how many children it supports, newest first.
 */
const SPONSORS_SQL = `
  SELECT a.id, a.name, a.email, a.locale, a.email_verified_at IS NOT NULL AS verified, a.google_id IS NOT NULL AS google,
         a.created_at, a.last_login_at,
         count(DISTINCT d.student_id)::text AS children, count(d.id)::text AS gifts, max(d.created_at) AS last_gift_at,
         coalesce((SELECT json_agg(json_build_object('currency', t.currency, 'amountMinor', t.total))
                   FROM (SELECT d2.currency, sum(d2.amount_minor)::int AS total FROM donations d2 JOIN donors o2 ON o2.id = d2.donor_id
                         WHERE o2.email = a.email AND ${countedDonations("d2")} GROUP BY d2.currency) t), '[]') AS given
  FROM sponsor_accounts a
  LEFT JOIN donors o ON o.email = a.email
  LEFT JOIN donations d ON d.donor_id = o.id AND ${countedDonations("d")}
  GROUP BY a.id
  ORDER BY a.created_at DESC`;

export const adminSponsorRoutes = Router();

adminSponsorRoutes.get("/sponsors", requirePermission("sponsorship:read"), async (_request, response) => {
  const rows: SponsorRow[] = await dataSource.query(SPONSORS_SQL);
  response.json(
    rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      locale: row.locale,
      verified: row.verified,
      google: row.google,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      children: Number(row.children),
      gifts: Number(row.gifts),
      lastGiftAt: row.last_gift_at,
      given: row.given,
    })),
  );
});
