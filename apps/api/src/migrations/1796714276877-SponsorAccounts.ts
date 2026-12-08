import { MigrationInterface, QueryRunner } from "typeorm";

export class SponsorAccounts1796714276877 implements MigrationInterface {
    name = 'SponsorAccounts1796714276877'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "sponsor_accounts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" text NOT NULL, "name" text NOT NULL, "password_hash" text, "google_id" text, "email_verified_at" TIMESTAMP WITH TIME ZONE, "locale" text NOT NULL DEFAULT 'en', "last_login_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_9e86867a5b655af5bb849200137" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_312c456f1e1c6d68c9d62f0c6d" ON "sponsor_accounts"  ("email") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_7148d45e507283bf6f90768f8d" ON "sponsor_accounts"  ("google_id") WHERE google_id IS NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_7148d45e507283bf6f90768f8d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_312c456f1e1c6d68c9d62f0c6d"`);
        await queryRunner.query(`DROP TABLE "sponsor_accounts"`);
    }

}
