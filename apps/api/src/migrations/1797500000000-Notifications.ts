import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Centralised notifications: reliable outbox (backoff, claiming, dead-letter), categories and
 * dedupe keys on the bell, sponsor notifications, preferences, templates, Stripe event log and
 * the subscription id on recurring gifts. Additive and repeatable; nothing is dropped.
 */
export class Notifications1797500000000 implements MigrationInterface {
  name = "Notifications1797500000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    const q = (sql: string) => queryRunner.query(sql);
    await q(`ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "next_attempt_at" timestamptz`);
    await q(`ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "locked_at" timestamptz`);
    await q(`ALTER TABLE "notifications" ADD COLUMN IF NOT EXISTS "category" text`);
    await q(`CREATE INDEX IF NOT EXISTS "IDX_notifications_due" ON "notifications" ("status", "next_attempt_at")`);
    // The old sender gave up on these for good: keep them visible as dead letters (staff can retry them).
    await q(`UPDATE "notifications" SET "status" = 'dead' WHERE "status" = 'failed'`);

    await q(`ALTER TABLE "staff_notifications" ADD COLUMN IF NOT EXISTS "category" text NOT NULL DEFAULT 'system'`);
    await q(`ALTER TABLE "staff_notifications" ADD COLUMN IF NOT EXISTS "severity" text NOT NULL DEFAULT 'info'`);
    await q(`ALTER TABLE "staff_notifications" ADD COLUMN IF NOT EXISTS "dedupe_key" text`);
    await q(`ALTER TABLE "staff_notifications" ADD COLUMN IF NOT EXISTS "archived_at" timestamptz`);
    await q(`UPDATE "staff_notifications" SET "category" = CASE "kind" WHEN 'new-payment' THEN 'payment' WHEN 'gift-offer' THEN 'payment' WHEN 'child-letter' THEN 'child' WHEN 'contact-message' THEN 'message' ELSE 'system' END`);
    await q(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_staff_notifications_dedupe" ON "staff_notifications" ("dedupe_key") WHERE dedupe_key IS NOT NULL`);

    await q(`CREATE TABLE IF NOT EXISTS "sponsor_notifications" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" text NOT NULL, "kind" text NOT NULL,
      "category" text NOT NULL DEFAULT 'system', "severity" text NOT NULL DEFAULT 'info', "title" text NOT NULL,
      "body" text NOT NULL DEFAULT '', "link" text NOT NULL DEFAULT '', "dedupe_key" text,
      "read_at" timestamptz, "archived_at" timestamptz, "created_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "PK_sponsor_notifications" PRIMARY KEY ("id"))`);
    await q(`CREATE INDEX IF NOT EXISTS "IDX_sponsor_notifications_email" ON "sponsor_notifications" ("email", "read_at")`);
    await q(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_sponsor_notifications_dedupe" ON "sponsor_notifications" ("dedupe_key") WHERE dedupe_key IS NOT NULL`);

    await q(`CREATE TABLE IF NOT EXISTS "notification_preferences" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "owner_type" text NOT NULL, "owner_id" text NOT NULL,
      "category" text NOT NULL, "channel" text NOT NULL, "enabled" boolean NOT NULL,
      "updated_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_notification_preferences" PRIMARY KEY ("id"))`);
    await q(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_notification_preferences_owner" ON "notification_preferences" ("owner_type", "owner_id", "category", "channel")`);

    await q(`CREATE TABLE IF NOT EXISTS "notification_templates" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" text NOT NULL, "locale" text NOT NULL,
      "subject" text NOT NULL, "body" text NOT NULL, "updated_by" uuid,
      "updated_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_notification_templates" PRIMARY KEY ("id"))`);
    await q(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_notification_templates_key" ON "notification_templates" ("key", "locale")`);

    await q(`CREATE TABLE IF NOT EXISTS "stripe_events" (
      "id" text NOT NULL, "type" text NOT NULL, "processed_at" timestamptz,
      "created_at" timestamptz NOT NULL DEFAULT now(), CONSTRAINT "PK_stripe_events" PRIMARY KEY ("id"))`);

    await q(`ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "subscription_id" text`);
    await q(`CREATE INDEX IF NOT EXISTS "IDX_donations_subscription" ON "donations" ("subscription_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const q = (sql: string) => queryRunner.query(sql);
    await q(`DROP TABLE IF EXISTS "stripe_events"`);
    await q(`DROP TABLE IF EXISTS "notification_templates"`);
    await q(`DROP TABLE IF EXISTS "notification_preferences"`);
    await q(`DROP TABLE IF EXISTS "sponsor_notifications"`);
    await q(`ALTER TABLE "donations" DROP COLUMN IF EXISTS "subscription_id"`);
    await q(`ALTER TABLE "notifications" DROP COLUMN IF EXISTS "category", DROP COLUMN IF EXISTS "locked_at", DROP COLUMN IF EXISTS "next_attempt_at"`);
    await q(`ALTER TABLE "staff_notifications" DROP COLUMN IF EXISTS "archived_at", DROP COLUMN IF EXISTS "dedupe_key", DROP COLUMN IF EXISTS "severity", DROP COLUMN IF EXISTS "category"`);
  }
}
