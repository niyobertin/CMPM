import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Unified sponsor profiles and sponsorship agreements.
 *
 * Safe and repeatable: columns and the table are added only when missing; existing donors and
 * sponsor accounts are linked by email without deleting anything; historical child gifts become
 * sponsorship agreements (one per donor/child) so existing data stays visible.
 */
export class Sponsorships1797400000000 implements MigrationInterface {
  name = "Sponsorships1797400000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "donors" ADD COLUMN IF NOT EXISTS "country" text`);
    await queryRunner.query(`ALTER TABLE "donors" ADD COLUMN IF NOT EXISTS "is_sponsor" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "donors" ADD COLUMN IF NOT EXISTS "sponsor_account_id" uuid`);
    await queryRunner.query(`ALTER TABLE "donors" ADD COLUMN IF NOT EXISTS "archived_at" timestamptz`);
    await queryRunner.query(`ALTER TABLE "donors" ADD COLUMN IF NOT EXISTS "notes" text`);
    await queryRunner.query(`ALTER TABLE "sponsor_accounts" ADD COLUMN IF NOT EXISTS "active" boolean NOT NULL DEFAULT true`);
    await queryRunner.query(`ALTER TABLE "sponsor_accounts" ADD COLUMN IF NOT EXISTS "archived_at" timestamptz`);

    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "sponsorships" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
      "reference" text NOT NULL,
      "donor_id" uuid NOT NULL,
      "student_id" uuid NOT NULL,
      "amount_minor" integer NOT NULL,
      "currency" text NOT NULL DEFAULT 'USD',
      "frequency" text NOT NULL DEFAULT 'monthly',
      "status" text NOT NULL DEFAULT 'pending',
      "started_at" timestamptz,
      "next_payment_at" timestamptz,
      "last_payment_at" timestamptz,
      "notes" text,
      "created_by" uuid,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      "updated_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "PK_sponsorships_id" PRIMARY KEY ("id"),
      CONSTRAINT "CHK_sponsorships_amount" CHECK ("amount_minor" > 0),
      CONSTRAINT "CHK_sponsorships_currency" CHECK ("currency" IN ('USD', 'RWF'))
    )`);
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_sponsorships_reference" ON "sponsorships" ("reference")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_sponsorships_donor" ON "sponsorships" ("donor_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_sponsorships_student" ON "sponsorships" ("student_id")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_sponsorships_status" ON "sponsorships" ("status")`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_sponsorships_next_payment" ON "sponsorships" ("next_payment_at")`);
    // One live agreement per sponsor and child; archived/cancelled history may accumulate.
    await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_sponsorships_live_pair" ON "sponsorships" ("donor_id", "student_id") WHERE "status" IN ('pending', 'active', 'paused')`);

    await queryRunner.query(`ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "sponsorship_id" uuid`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_donations_sponsorship" ON "donations" ("sponsorship_id")`);

    // Link existing donors to portal accounts by email, then create a profile for accounts without one.
    await queryRunner.query(`
      UPDATE "donors" d
      SET "sponsor_account_id" = a."id"
      FROM "sponsor_accounts" a
      WHERE lower(d."email") = lower(a."email") AND d."sponsor_account_id" IS NULL
        AND NOT EXISTS (SELECT 1 FROM "donors" linked WHERE linked."sponsor_account_id" = a."id")
    `);
    await queryRunner.query(`
      INSERT INTO "donors" ("type", "name", "email", "locale", "is_sponsor", "sponsor_account_id", "created_at")
      SELECT 'individual', a."name", a."email", coalesce(a."locale", 'en'), true, a."id", a."created_at"
      FROM "sponsor_accounts" a
      WHERE NOT EXISTS (SELECT 1 FROM "donors" d WHERE d."sponsor_account_id" = a."id")
    `);
    await queryRunner.query(`
      UPDATE "donors" d SET "is_sponsor" = true
      WHERE d."sponsor_account_id" IS NOT NULL
         OR EXISTS (SELECT 1 FROM "donations" n WHERE n."donor_id" = d."id" AND n."student_id" IS NOT NULL)
    `);

    // Historical child gifts become agreements (active when confirmed money exists, pending when still open).
    await queryRunner.query(`
      INSERT INTO "sponsorships" ("reference", "donor_id", "student_id", "amount_minor", "currency", "frequency", "status", "started_at", "last_payment_at", "next_payment_at", "created_at", "updated_at")
      SELECT
        'SP-' || upper(substr(md5(g."donor_id"::text || g."student_id"::text), 1, 8)),
        g."donor_id",
        g."student_id",
        (array_agg(g."amount_minor" ORDER BY g."created_at" DESC))[1],
        (array_agg(g."currency" ORDER BY g."created_at" DESC))[1],
        CASE WHEN bool_or(g."frequency" = 'monthly') THEN 'monthly' ELSE 'once' END,
        CASE
          WHEN bool_or(g."status" = 'succeeded') THEN 'active'
          WHEN bool_or(g."status" = 'pending') THEN 'pending'
          ELSE 'cancelled'
        END,
        min(g."created_at") FILTER (WHERE g."status" = 'succeeded'),
        max(g."confirmed_at") FILTER (WHERE g."status" = 'succeeded'),
        CASE WHEN bool_or(g."status" = 'succeeded') AND bool_or(g."frequency" = 'monthly')
             THEN max(g."confirmed_at") FILTER (WHERE g."status" = 'succeeded') + interval '1 month'
             ELSE NULL END,
        min(g."created_at"),
        max(g."created_at")
      FROM "donations" g
      WHERE g."student_id" IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM "sponsorships" s WHERE s."donor_id" = g."donor_id" AND s."student_id" = g."student_id")
      GROUP BY g."donor_id", g."student_id"
    `);
    await queryRunner.query(`
      UPDATE "donations" d SET "sponsorship_id" = s."id"
      FROM "sponsorships" s
      WHERE d."sponsorship_id" IS NULL AND d."student_id" = s."student_id" AND d."donor_id" = s."donor_id"
    `);

    // Foreign keys are added after the backfill; ignore if a previous run already created them.
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "donors" ADD CONSTRAINT "FK_donors_sponsor_account" FOREIGN KEY ("sponsor_account_id") REFERENCES "sponsor_accounts"("id") ON DELETE SET NULL;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE UNIQUE INDEX "IDX_donors_sponsor_account" ON "donors" ("sponsor_account_id") WHERE "sponsor_account_id" IS NOT NULL;
      EXCEPTION WHEN duplicate_table THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "sponsorships" ADD CONSTRAINT "FK_sponsorships_donor" FOREIGN KEY ("donor_id") REFERENCES "donors"("id") ON DELETE RESTRICT;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "sponsorships" ADD CONSTRAINT "FK_sponsorships_student" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE RESTRICT;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "donations" ADD CONSTRAINT "FK_donations_sponsorship" FOREIGN KEY ("sponsorship_id") REFERENCES "sponsorships"("id") ON DELETE SET NULL;
      EXCEPTION WHEN duplicate_object THEN NULL; END $$
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "donations" DROP CONSTRAINT IF EXISTS "FK_donations_sponsorship"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_donations_sponsorship"`);
    await queryRunner.query(`ALTER TABLE "donations" DROP COLUMN IF EXISTS "sponsorship_id"`);
    await queryRunner.query(`ALTER TABLE "sponsorships" DROP CONSTRAINT IF EXISTS "FK_sponsorships_student"`);
    await queryRunner.query(`ALTER TABLE "sponsorships" DROP CONSTRAINT IF EXISTS "FK_sponsorships_donor"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sponsorships"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_donors_sponsor_account"`);
    await queryRunner.query(`ALTER TABLE "donors" DROP CONSTRAINT IF EXISTS "FK_donors_sponsor_account"`);
    await queryRunner.query(`ALTER TABLE "sponsor_accounts" DROP COLUMN IF EXISTS "archived_at"`);
    await queryRunner.query(`ALTER TABLE "sponsor_accounts" DROP COLUMN IF EXISTS "active"`);
    await queryRunner.query(`ALTER TABLE "donors" DROP COLUMN IF EXISTS "notes"`);
    await queryRunner.query(`ALTER TABLE "donors" DROP COLUMN IF EXISTS "archived_at"`);
    await queryRunner.query(`ALTER TABLE "donors" DROP COLUMN IF EXISTS "sponsor_account_id"`);
    await queryRunner.query(`ALTER TABLE "donors" DROP COLUMN IF EXISTS "is_sponsor"`);
    await queryRunner.query(`ALTER TABLE "donors" DROP COLUMN IF EXISTS "country"`);
  }
}
