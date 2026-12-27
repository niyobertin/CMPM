import type { MigrationInterface, QueryRunner } from "typeorm";

/** When the sponsor was last reminded about a late payment. */
export class PaymentReminders1797900000000 implements MigrationInterface {
  name = "PaymentReminders1797900000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "sponsorships" ADD COLUMN IF NOT EXISTS "last_reminder_at" TIMESTAMP WITH TIME ZONE`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "sponsorships" DROP COLUMN IF EXISTS "last_reminder_at"`);
  }
}
