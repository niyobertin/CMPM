import type { MigrationInterface, QueryRunner } from "typeorm";

/** When each session was last used, so idle ones can be ended. Existing sessions start their 30 minutes now. */
export class SessionActivity1798000000000 implements MigrationInterface {
  name = "SessionActivity1798000000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ["sessions", "sponsor_tokens"]) {
      await queryRunner.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "last_seen_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ["sessions", "sponsor_tokens"]) await queryRunner.query(`ALTER TABLE "${table}" DROP COLUMN IF EXISTS "last_seen_at"`);
  }
}
