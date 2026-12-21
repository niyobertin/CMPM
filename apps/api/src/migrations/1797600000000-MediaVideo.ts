import type { MigrationInterface, QueryRunner } from "typeorm";

/** Video in the media library: what kind of file each item is, and a thumbnail for videos. Additive. */
export class MediaVideo1797600000000 implements MigrationInterface {
  name = "MediaVideo1797600000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "kind" text NOT NULL DEFAULT 'image'`);
    await queryRunner.query(`ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "poster_url" text`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "media" DROP COLUMN IF EXISTS "poster_url", DROP COLUMN IF EXISTS "kind"`);
  }
}
