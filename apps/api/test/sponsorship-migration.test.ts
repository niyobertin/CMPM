import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { dataSource } from "../src/data-source";
import { Sponsorships1797400000000 } from "../src/migrations/1797400000000-Sponsorships";
import { startApi, stopApi } from "./helpers";

/** Runs the migration SQL directly, as a deploy would apply it again on existing data. */
async function reapply(): Promise<void> {
  const runner = dataSource.createQueryRunner();
  await runner.connect();
  try {
    await new Sponsorships1797400000000().up(runner);
  } finally {
    await runner.release();
  }
}

async function rollback(): Promise<void> {
  const runner = dataSource.createQueryRunner();
  await runner.connect();
  try {
    await new Sponsorships1797400000000().down(runner);
  } finally {
    await runner.release();
  }
}

describe("sponsorship migration on existing data", () => {
  let legacyDonorId = "";
  let secondAccountId = "";
  let studentId = "";
  let donationId = "";

  before(async () => {
    await startApi();
    await dataSource.query(`INSERT INTO sponsor_accounts (email, name, locale) VALUES ('legacy@test.local', 'Legacy Account', 'fr')`);
    const [donor] = await dataSource.query(
      `INSERT INTO donors (type, name, email, locale) VALUES ('individual', 'Legacy Guest', 'Legacy@Test.local', 'en') RETURNING id`,
    );
    legacyDonorId = donor.id;
    const [account] = await dataSource.query(
      `INSERT INTO sponsor_accounts (email, name, locale) VALUES ('second@test.local', 'Second Account', 'en') RETURNING id`,
    );
    secondAccountId = account.id;
    const [student] = await dataSource.query(
      `INSERT INTO students (code, full_name, consent, published) VALUES ('legacycode01', 'Legacy Child', true, true) RETURNING id`,
    );
    studentId = student.id;
    const [donation] = await dataSource.query(
      `INSERT INTO donations (reference, donor_id, amount_minor, currency, purpose, student_id, frequency, method, status, provider, locale, confirmed_at)
       VALUES ('CMP-LEGACY-1', $1, 15000, 'RWF', 'student', $2, 'monthly', 'mtn_momo', 'succeeded', 'test', 'en', now())
       RETURNING id`,
      [legacyDonorId, studentId],
    );
    donationId = donation.id;
  });
  after(stopApi);

  test("links accounts, creates missing profiles and backfills historical sponsorships without duplicates", async () => {
    await reapply();
    const donors = await dataSource.query(`SELECT id, email, sponsor_account_id, is_sponsor FROM donors WHERE lower(email) IN ('legacy@test.local', 'second@test.local') ORDER BY email`);
    assert.equal(donors.length, 2, "no duplicate donor profiles are created");
    const legacy = donors.find((row: { email: string }) => row.email.toLowerCase() === "legacy@test.local");
    assert.equal(legacy.id, legacyDonorId);
    assert.ok(legacy.sponsor_account_id, "the existing guest donor is linked to the account by email");
    assert.equal(legacy.is_sponsor, true);
    const second = donors.find((row: { email: string }) => row.email === "second@test.local");
    assert.equal(second.sponsor_account_id, secondAccountId);
    assert.equal(second.is_sponsor, true);

    const sponsorships = await dataSource.query(
      `SELECT id, reference, status, amount_minor, currency, frequency FROM sponsorships WHERE donor_id = $1 AND student_id = $2`,
      [legacyDonorId, studentId],
    );
    assert.equal(sponsorships.length, 1);
    assert.equal(sponsorships[0].status, "active");
    assert.equal(sponsorships[0].amount_minor, 15000);
    assert.equal(sponsorships[0].currency, "RWF");
    assert.equal(sponsorships[0].frequency, "monthly");
    assert.match(sponsorships[0].reference, /^SP-/);

    const [linked] = await dataSource.query(`SELECT sponsorship_id FROM donations WHERE id = $1`, [donationId]);
    assert.equal(linked.sponsorship_id, sponsorships[0].id);

    await reapply();
    assert.equal(await dataSource.query(`SELECT count(*)::int AS count FROM sponsorships WHERE donor_id = $1`, [legacyDonorId]).then(([row]) => row.count), 1);
    assert.equal(await dataSource.query(`SELECT count(*)::int AS count FROM donors WHERE lower(email) = 'legacy@test.local'`).then(([row]) => row.count), 1);
    const [kept] = await dataSource.query(`SELECT amount_minor, status, reference, sponsorship_id FROM donations WHERE id = $1`, [donationId]);
    assert.equal(kept.amount_minor, 15000);
    assert.equal(kept.status, "succeeded");
    assert.equal(kept.reference, "CMP-LEGACY-1");
  });

  test("rollback drops only the new schema and re-applying restores the links", async () => {
    await rollback();
    const table = await dataSource.query(`SELECT to_regclass('public.sponsorships') AS name`);
    assert.equal(table[0].name, null);
    const [donation] = await dataSource.query(`SELECT amount_minor, status, reference FROM donations WHERE id = $1`, [donationId]);
    assert.equal(donation.amount_minor, 15000, "existing financial rows survive rollback");
    const donors = await dataSource.query(`SELECT count(*)::int AS count FROM donors WHERE lower(email) IN ('legacy@test.local', 'second@test.local')`);
    assert.equal(donors[0].count, 2);

    await reapply();
    const [linked] = await dataSource.query(
      `SELECT s.id FROM sponsorships s JOIN donations d ON d.sponsorship_id = s.id WHERE d.id = $1 AND s.donor_id = $2`,
      [donationId, legacyDonorId],
    );
    assert.ok(linked?.id, "re-applying the migration rebuilds the sponsorship link");
  });
});
