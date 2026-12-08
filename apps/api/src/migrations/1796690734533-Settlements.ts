import { MigrationInterface, QueryRunner } from "typeorm";

export class Settlements1796690734533 implements MigrationInterface {
    name = 'Settlements1796690734533'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "settlements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "provider" text NOT NULL, "bank_reference" text NOT NULL, "settled_on" date NOT NULL, "currency" text NOT NULL, "gross_minor" integer NOT NULL, "fees_minor" integer NOT NULL DEFAULT '0', "net_minor" integer NOT NULL, "note" text NOT NULL DEFAULT '', "created_by" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_5f523ce152b84e818bff9467aab" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "settlement_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "settlement_id" uuid NOT NULL, "external_reference" text NOT NULL, "amount_minor" integer NOT NULL, "fee_minor" integer NOT NULL DEFAULT '0', "donation_id" uuid, CONSTRAINT "PK_0b6ae2a718e28913715e5128a24" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_095cc2ffb95a537f308a32a647" ON "settlement_items"  ("settlement_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_21ed1de3cb4bdf7a2d42af95e1" ON "settlement_items"  ("external_reference") `);
        await queryRunner.query(`CREATE INDEX "IDX_0d532b41ee3ca86678c5270680" ON "settlement_items"  ("donation_id") `);
        await queryRunner.query(`ALTER TABLE "settlement_items" ADD CONSTRAINT "FK_095cc2ffb95a537f308a32a647d" FOREIGN KEY ("settlement_id") REFERENCES "settlements"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "settlement_items" DROP CONSTRAINT "FK_095cc2ffb95a537f308a32a647d"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0d532b41ee3ca86678c5270680"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_21ed1de3cb4bdf7a2d42af95e1"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_095cc2ffb95a537f308a32a647"`);
        await queryRunner.query(`DROP TABLE "settlement_items"`);
        await queryRunner.query(`DROP TABLE "settlements"`);
    }

}
