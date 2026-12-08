import { MigrationInterface, QueryRunner } from "typeorm";

export class Newsletter1796711145587 implements MigrationInterface {
    name = 'Newsletter1796711145587'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "newsletter_campaigns" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "subject" text NOT NULL, "body" text NOT NULL, "locale" text NOT NULL DEFAULT 'all', "status" text NOT NULL DEFAULT 'sending', "recipients" integer NOT NULL DEFAULT '0', "delivered" integer NOT NULL DEFAULT '0', "failed" integer NOT NULL DEFAULT '0', "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "sent_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_1be7d98b30fb6093017fc531b04" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "newsletter_campaigns"`);
    }

}
