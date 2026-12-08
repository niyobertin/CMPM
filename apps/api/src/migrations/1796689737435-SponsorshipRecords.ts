import { MigrationInterface, QueryRunner } from "typeorm";

export class SponsorshipRecords1796689737435 implements MigrationInterface {
    name = 'SponsorshipRecords1796689737435'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "allocations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "student_id" uuid NOT NULL, "amount_minor" integer NOT NULL, "note" text NOT NULL, "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ca63099fc248466264af0fa6f1f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_9ba0e0ec3b57d1accb6b5df2f2" ON "allocations"  ("student_id") `);
        await queryRunner.query(`CREATE TABLE "progress_reports" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "student_id" uuid NOT NULL, "term" text NOT NULL, "average" numeric(5,2), "position" text NOT NULL DEFAULT '', "attendance" text NOT NULL DEFAULT '', "comment" text NOT NULL DEFAULT '', "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_175179020a43d5ec75ab1d6a04f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_59469a3343cf600c23cff2d641" ON "progress_reports"  ("student_id") `);
        await queryRunner.query(`CREATE TABLE "student_documents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "student_id" uuid NOT NULL, "name" text NOT NULL, "kind" text NOT NULL, "content_type" text NOT NULL, "size" integer NOT NULL, "data" bytea NOT NULL, "uploaded_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_b5805e41001d410755048c8dfc4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_8b0e086cbeca4ba69aadaac854" ON "student_documents"  ("student_id") `);
        await queryRunner.query(`ALTER TABLE "allocations" ADD CONSTRAINT "FK_9ba0e0ec3b57d1accb6b5df2f25" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "progress_reports" ADD CONSTRAINT "FK_59469a3343cf600c23cff2d6416" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "student_documents" ADD CONSTRAINT "FK_8b0e086cbeca4ba69aadaac8541" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "student_documents" DROP CONSTRAINT "FK_8b0e086cbeca4ba69aadaac8541"`);
        await queryRunner.query(`ALTER TABLE "progress_reports" DROP CONSTRAINT "FK_59469a3343cf600c23cff2d6416"`);
        await queryRunner.query(`ALTER TABLE "allocations" DROP CONSTRAINT "FK_9ba0e0ec3b57d1accb6b5df2f25"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8b0e086cbeca4ba69aadaac854"`);
        await queryRunner.query(`DROP TABLE "student_documents"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_59469a3343cf600c23cff2d641"`);
        await queryRunner.query(`DROP TABLE "progress_reports"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9ba0e0ec3b57d1accb6b5df2f2"`);
        await queryRunner.query(`DROP TABLE "allocations"`);
    }

}
