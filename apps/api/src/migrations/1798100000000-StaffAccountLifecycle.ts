import type { MigrationInterface, QueryRunner } from "typeorm";

/** Removing staff accounts, offering a new password after an invitation, and "forgot password" links. */
export class StaffAccountLifecycle1798100000000 implements MigrationInterface {
  name = "StaffAccountLifecycle1798100000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "password_temporary" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "removed_at" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(`CREATE TABLE "staff_password_resets" (
      "id" text NOT NULL,
      "user_id" uuid NOT NULL,
      "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
      "used_at" TIMESTAMP WITH TIME ZONE,
      "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      CONSTRAINT "PK_staff_password_resets" PRIMARY KEY ("id"),
      CONSTRAINT "FK_staff_password_resets_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
    )`);
    await queryRunner.query(`CREATE INDEX "IDX_staff_password_resets_user" ON "staff_password_resets" ("user_id")`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "staff_password_resets"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "removed_at"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "password_temporary"`);
  }
}
