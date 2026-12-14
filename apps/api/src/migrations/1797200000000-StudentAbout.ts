import type { MigrationInterface, QueryRunner } from "typeorm";

/** Adds what the Ministry records about each child: date of birth, family details (staff only) and favourites (public). Only adds columns. */
export class StudentAbout1797200000000 implements MigrationInterface {
  name = "StudentAbout1797200000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "students" ADD "date_of_birth" date`);
    await queryRunner.query(`ALTER TABLE "students" ADD "gender" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "father_name" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "mother_name" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "siblings" integer`);
    await queryRunner.query(`ALTER TABLE "students" ADD "family_info" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "favorite_subject" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "favorite_colour" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "favorite_food" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "favorite_game" text NOT NULL DEFAULT ''`);
    await queryRunner.query(`ALTER TABLE "students" ADD "dream" text NOT NULL DEFAULT ''`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const column of ["dream", "favorite_game", "favorite_food", "favorite_colour", "favorite_subject", "family_info", "siblings", "mother_name", "father_name", "gender", "date_of_birth"]) {
      await queryRunner.query(`ALTER TABLE "students" DROP COLUMN "${column}"`);
    }
  }
}
