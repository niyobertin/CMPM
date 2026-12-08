import { MigrationInterface, QueryRunner } from "typeorm";

export class SponsorPortal1796711366074 implements MigrationInterface {
    name = 'SponsorPortal1796711366074'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "sponsor_tokens" ("id" text NOT NULL, "email" text NOT NULL, "kind" text NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "used_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_93d6b9071d0024877fb0f3081ea" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ed0d54f6d449f00ae8f69226a3" ON "sponsor_tokens"  ("email") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_ed0d54f6d449f00ae8f69226a3"`);
        await queryRunner.query(`DROP TABLE "sponsor_tokens"`);
    }

}
