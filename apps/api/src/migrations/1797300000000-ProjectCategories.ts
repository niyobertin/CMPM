import type { MigrationInterface, QueryRunner } from "typeorm";

const starter = [
  ["sponsorship", "Sponsorship"],
  ["widows", "Widows"],
  ["empowerment", "Empowerment"],
  ["evangelism", "Evangelism"],
  ["shelter", "Shelter"],
  ["food-distribution", "Food Distribution"],
] as const;

/**
 * Project categories (managed in the dashboard), a region for each project, and the country of a mobile money payer.
 * Existing projects are kept: each gets a starting category from its focus area and is shown in both regions;
 * staff can change either from the project form. Only adds a table and a column.
 */
export class ProjectCategories1797300000000 implements MigrationInterface {
  name = "ProjectCategories1797300000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "project_categories" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
      "slug" text NOT NULL,
      "name" jsonb NOT NULL,
      "sort_order" integer NOT NULL DEFAULT 0,
      "active" boolean NOT NULL DEFAULT true,
      "updated_by" uuid,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      "updated_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "PK_project_categories_id" PRIMARY KEY ("id")
    )`);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_project_categories_slug" ON "project_categories" ("slug")`);
    for (const [order, [slug, name]] of starter.entries()) {
      await queryRunner.query(`INSERT INTO "project_categories" ("slug", "name", "sort_order") VALUES ($1, $2::jsonb, $3)`, [slug, JSON.stringify({ en: name }), order]);
    }
    await queryRunner.query(`UPDATE "content_entries" SET "data" = "data" || jsonb_build_object(
      'category', CASE "data"->>'focus' WHEN 'shelter' THEN 'shelter' WHEN 'learning' THEN 'sponsorship' ELSE 'empowerment' END,
      'audience', 'both'
    ) WHERE "type" = 'programmes' AND NOT ("data" ? 'category')`);
    await queryRunner.query(`ALTER TABLE "donations" ADD "payer_country" text`);
    await queryRunner.query(`UPDATE "donations" SET "payer_country" = 'RW' WHERE "payer_phone" IS NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "donations" DROP COLUMN "payer_country"`);
    await queryRunner.query(`UPDATE "content_entries" SET "data" = "data" - 'category' - 'audience' WHERE "type" = 'programmes'`);
    await queryRunner.query(`DROP TABLE "project_categories"`);
  }
}
