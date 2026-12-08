import { MigrationInterface, QueryRunner } from "typeorm";

export class Sponsorship1796687999059 implements MigrationInterface {
    name = 'Sponsorship1796687999059'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "students" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" text NOT NULL, "full_name" text NOT NULL, "school" text NOT NULL DEFAULT '', "class_name" text NOT NULL DEFAULT '', "location" text NOT NULL DEFAULT '', "birth_year" integer, "background" text NOT NULL DEFAULT '', "needs" jsonb NOT NULL DEFAULT '[]', "goal_minor" integer NOT NULL DEFAULT '0', "photo_url" text, "photo_key" text, "consent" boolean NOT NULL DEFAULT false, "published" boolean NOT NULL DEFAULT false, "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7d7f07271ad4ce999880713f05e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_75fc8d4dc627f6a1abee8fdb53" ON "students"  ("code") `);
        await queryRunner.query(`CREATE INDEX "IDX_d5a3ff1c279796d9f74a6a9688" ON "students"  ("published") `);
        await queryRunner.query(`CREATE TABLE "student_updates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "student_id" uuid NOT NULL, "title" text NOT NULL, "body" text NOT NULL, "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_3f872cff8e1884b2ee9c0ee4805" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_47e4f26eebe7fc45b84ad94456" ON "student_updates"  ("student_id") `);
        await queryRunner.query(`ALTER TABLE "student_updates" ADD CONSTRAINT "FK_47e4f26eebe7fc45b84ad944561" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "student_updates" DROP CONSTRAINT "FK_47e4f26eebe7fc45b84ad944561"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_47e4f26eebe7fc45b84ad94456"`);
        await queryRunner.query(`DROP TABLE "student_updates"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d5a3ff1c279796d9f74a6a9688"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_75fc8d4dc627f6a1abee8fdb53"`);
        await queryRunner.query(`DROP TABLE "students"`);
    }

}
