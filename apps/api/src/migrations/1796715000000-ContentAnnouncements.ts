import type { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Records when subscribers were emailed about a content entry. Entries already published are
 * marked as announced, so editing an old event or campaign never emails everyone.
 */
export class ContentAnnouncements1796715000000 implements MigrationInterface {
  name = "ContentAnnouncements1796715000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "content_entries" ADD "announced_at" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(`UPDATE "content_entries" SET "announced_at" = now() WHERE "status" = 'published'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "content_entries" DROP COLUMN "announced_at"`);
  }
}
