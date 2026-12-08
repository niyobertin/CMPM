import { MigrationInterface, QueryRunner } from "typeorm";

export class SponsorLetters1796713871797 implements MigrationInterface {
    name = 'SponsorLetters1796713871797'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "child_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "student_id" uuid NOT NULL, "donor_id" uuid NOT NULL, "subject" text NOT NULL, "body" text NOT NULL, "locale" text NOT NULL, "status" text NOT NULL DEFAULT 'new', "read_at" TIMESTAMP WITH TIME ZONE, "delivered_at" TIMESTAMP WITH TIME ZONE, "handled_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e29bbd3059d099259625d8324fb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5ceb895b0d5c3c1c61ae6644a2" ON "child_messages"  ("student_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_f40a886e3f171d6359e2b0e6f7" ON "child_messages"  ("donor_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_b8710be7a7617062b627e19ccd" ON "child_messages"  ("status") `);
        await queryRunner.query(`CREATE TABLE "staff_notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "kind" text NOT NULL, "title" text NOT NULL, "body" text NOT NULL DEFAULT '', "link" text NOT NULL, "read_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6ec031276e7f643e3795045de3e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f25a78832118ca2abd15b001a5" ON "staff_notifications"  ("user_id", "read_at") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_f25a78832118ca2abd15b001a5"`);
        await queryRunner.query(`DROP TABLE "staff_notifications"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b8710be7a7617062b627e19ccd"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f40a886e3f171d6359e2b0e6f7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5ceb895b0d5c3c1c61ae6644a2"`);
        await queryRunner.query(`DROP TABLE "child_messages"`);
    }

}
