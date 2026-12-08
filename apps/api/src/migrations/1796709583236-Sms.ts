import { MigrationInterface, QueryRunner } from "typeorm";

export class Sms1796709583236 implements MigrationInterface {
    name = 'Sms1796709583236'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "sms_contacts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "phone" text NOT NULL, "name" text NOT NULL DEFAULT '', "locale" text NOT NULL DEFAULT 'rw', "opted_out" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_ccaa21ee5d3f4f49ded7230ed5a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_5e2f7bf27fc705c3945cb59663" ON "sms_contacts"  ("phone") `);
        await queryRunner.query(`CREATE TABLE "sms_groups" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" text NOT NULL, "description" text NOT NULL DEFAULT '', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_0d9bfa3f64a484e7246a003df37" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_baa0b0cece3f38d992a94cfa7c" ON "sms_groups"  ("name") `);
        await queryRunner.query(`CREATE TABLE "sms_group_members" ("group_id" uuid NOT NULL, "contact_id" uuid NOT NULL, CONSTRAINT "PK_435fcf0809a96996a9379625313" PRIMARY KEY ("group_id", "contact_id"))`);
        await queryRunner.query(`CREATE TABLE "sms_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" text NOT NULL, "body" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_940ef6d70e5e49587c1a2f3222d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "sms_campaigns" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" text NOT NULL, "group_id" uuid, "body" text NOT NULL, "sender_id" text NOT NULL, "status" text NOT NULL DEFAULT 'draft', "provider" text NOT NULL, "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "sent_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_1a04905875495d037325f561250" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "sms_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "campaign_id" uuid NOT NULL, "contact_id" uuid, "phone" text NOT NULL, "body" text NOT NULL, "status" text NOT NULL DEFAULT 'queued', "provider_message_id" text, "error" text, "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_6d4cfef86e93e3fde23954d11bc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2390ee1c99e805717ef1ea9677" ON "sms_messages"  ("campaign_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_c5ca8873c57083a5de85571761" ON "sms_messages"  ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_aba39e308acd03306fd46c86ec" ON "sms_messages"  ("provider_message_id") `);
        await queryRunner.query(`ALTER TABLE "sms_group_members" ADD CONSTRAINT "FK_d78cc2674c60ba1485773c9e6d8" FOREIGN KEY ("group_id") REFERENCES "sms_groups"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sms_group_members" ADD CONSTRAINT "FK_f361dcd9a3bfa1fc2389a2559f0" FOREIGN KEY ("contact_id") REFERENCES "sms_contacts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sms_messages" ADD CONSTRAINT "FK_2390ee1c99e805717ef1ea96770" FOREIGN KEY ("campaign_id") REFERENCES "sms_campaigns"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sms_messages" DROP CONSTRAINT "FK_2390ee1c99e805717ef1ea96770"`);
        await queryRunner.query(`ALTER TABLE "sms_group_members" DROP CONSTRAINT "FK_f361dcd9a3bfa1fc2389a2559f0"`);
        await queryRunner.query(`ALTER TABLE "sms_group_members" DROP CONSTRAINT "FK_d78cc2674c60ba1485773c9e6d8"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_aba39e308acd03306fd46c86ec"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c5ca8873c57083a5de85571761"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2390ee1c99e805717ef1ea9677"`);
        await queryRunner.query(`DROP TABLE "sms_messages"`);
        await queryRunner.query(`DROP TABLE "sms_campaigns"`);
        await queryRunner.query(`DROP TABLE "sms_templates"`);
        await queryRunner.query(`DROP TABLE "sms_group_members"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_baa0b0cece3f38d992a94cfa7c"`);
        await queryRunner.query(`DROP TABLE "sms_groups"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5e2f7bf27fc705c3945cb59663"`);
        await queryRunner.query(`DROP TABLE "sms_contacts"`);
    }

}
