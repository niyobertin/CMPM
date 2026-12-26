import type { MigrationInterface, QueryRunner } from "typeorm";

/** Staff review of payments (who, when, why rejected) and emailed sign-in codes. Additive: no data is changed. */
export class ReviewAndOtp1797800000000 implements MigrationInterface {
  name = "ReviewAndOtp1797800000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "donations" ADD COLUMN IF NOT EXISTS "reviewed_by" uuid, ADD COLUMN IF NOT EXISTS "reviewed_at" timestamptz, ADD COLUMN IF NOT EXISTS "rejection_reason" text`);
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "staff_otps" (
      "id" text NOT NULL,
      "user_id" uuid NOT NULL,
      "code_hash" text NOT NULL,
      "attempts" integer NOT NULL DEFAULT 0,
      "expires_at" timestamptz NOT NULL,
      "sent_at" timestamptz NOT NULL,
      "used_at" timestamptz,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "PK_staff_otps" PRIMARY KEY ("id"),
      CONSTRAINT "FK_staff_otps_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
    )`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_staff_otps_user" ON "staff_otps" ("user_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "staff_otps"`);
    await queryRunner.query(`ALTER TABLE "donations" DROP COLUMN IF EXISTS "reviewed_by", DROP COLUMN IF EXISTS "reviewed_at", DROP COLUMN IF EXISTS "rejection_reason"`);
  }
}
