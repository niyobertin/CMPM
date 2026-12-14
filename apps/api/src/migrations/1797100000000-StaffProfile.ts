import type { MigrationInterface, QueryRunner } from "typeorm";

/** Staff can keep their own phone number and job title. */
export class StaffProfile1797100000000 implements MigrationInterface {
  name = "StaffProfile1797100000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "phone" text`);
    await queryRunner.query(`ALTER TABLE "users" ADD "job_title" text`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "job_title"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "phone"`);
  }
}
