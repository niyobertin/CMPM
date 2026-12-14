import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Sponsorship moves from a per-need RWF list to one monthly amount in USD.
 * Existing goals were RWF, so convert them to USD cents at the published rate (1 USD = 1,400 RWF)
 * before dropping the old needs breakdown.
 */
export class AnnualSponsorshipUsd1797000000000 implements MigrationInterface {
  name = "AnnualSponsorshipUsd1797000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "students" SET "goal_minor" = round("goal_minor" * 100.0 / 1400)`);
    await queryRunner.query(`ALTER TABLE "students" DROP COLUMN "needs"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "students" ADD "needs" jsonb NOT NULL DEFAULT '[]'`);
    await queryRunner.query(`UPDATE "students" SET "goal_minor" = round("goal_minor" * 1400.0 / 100)`);
  }
}
