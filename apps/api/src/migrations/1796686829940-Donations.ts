import { MigrationInterface, QueryRunner } from "typeorm";

export class Donations1796686829940 implements MigrationInterface {
    name = 'Donations1796686829940'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Receipt numbers are sequential and never reused.
        await queryRunner.query(`CREATE SEQUENCE IF NOT EXISTS "receipt_number_seq" START 1`);
        await queryRunner.query(`CREATE TABLE "donors" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" text NOT NULL DEFAULT 'individual', "name" text NOT NULL, "organization" text, "email" text, "phone" text, "locale" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_7fafae759bcc8cc1dfa09c3fbcf" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_9243641c431b745a6fc60d6856" ON "donors"  ("email") `);
        await queryRunner.query(`CREATE TABLE "donations" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "reference" text NOT NULL, "donor_id" uuid NOT NULL, "amount_minor" integer NOT NULL, "currency" text NOT NULL, "purpose" text NOT NULL, "campaign_slug" text, "student_id" uuid, "frequency" text NOT NULL DEFAULT 'once', "anonymous" boolean NOT NULL DEFAULT false, "method" text NOT NULL, "status" text NOT NULL DEFAULT 'pending', "provider" text NOT NULL, "provider_reference" text, "payer_phone" text, "message" text, "locale" text NOT NULL, "receipt_number" integer, "is_test" boolean NOT NULL DEFAULT false, "confirmed_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c01355d6f6f50fc6d1b4a946abf" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_886502829ac274e30af4eb505c" ON "donations"  ("reference") `);
        await queryRunner.query(`CREATE INDEX "IDX_2749a600c1ac56773806de510c" ON "donations"  ("student_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_2d886169bfd096d9d2d120518b" ON "donations"  ("status") `);
        await queryRunner.query(`CREATE INDEX "IDX_45df7bb2a2e7435cb4647392cc" ON "donations"  ("created_at") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_fd2cebfdc156ce2b1e2bdf2b1f" ON "donations"  ("provider", "provider_reference") `);
        await queryRunner.query(`CREATE TABLE "donation_events" ("id" BIGSERIAL NOT NULL, "donation_id" uuid NOT NULL, "status" text NOT NULL, "source" text NOT NULL, "note" text, "user_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_97f7f37b16b5a9067c4f3da50e2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_8714884f52882b334570acdfb6" ON "donation_events"  ("donation_id") `);
        await queryRunner.query(`CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "channel" text NOT NULL, "kind" text NOT NULL, "dedupe_key" text NOT NULL, "recipient" text NOT NULL, "payload" jsonb NOT NULL, "status" text NOT NULL DEFAULT 'queued', "attempts" integer NOT NULL DEFAULT '0', "last_error" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "sent_at" TIMESTAMP WITH TIME ZONE, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_1ce34a3c9fd97cd56bcb734ca9" ON "notifications"  ("dedupe_key") `);
        await queryRunner.query(`CREATE INDEX "IDX_92f5d3a7779be163cbea7916c6" ON "notifications"  ("status") `);
        await queryRunner.query(`CREATE TABLE "gifts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "reference" text NOT NULL, "donor_id" uuid NOT NULL, "category" text NOT NULL, "description" text NOT NULL, "quantity" integer NOT NULL, "unit" text NOT NULL, "estimated_value_minor" integer, "currency" text NOT NULL DEFAULT 'RWF', "intended_for" text, "delivery" text NOT NULL, "status" text NOT NULL DEFAULT 'offered', "received_quantity" integer NOT NULL DEFAULT '0', "received_at" TIMESTAMP WITH TIME ZONE, "locale" text NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_54242922934e1f322861d116af7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_49e9ab6e4a6b6deacd88600989" ON "gifts"  ("reference") `);
        await queryRunner.query(`CREATE INDEX "IDX_db8200010c70d98bc0679c09a0" ON "gifts"  ("status") `);
        await queryRunner.query(`CREATE TABLE "gift_events" ("id" BIGSERIAL NOT NULL, "gift_id" uuid NOT NULL, "status" text NOT NULL, "note" text, "user_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_c0c1e49e267340b41cd0f0aa53e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5b15e2d0ff9dc164709b50e8fc" ON "gift_events"  ("gift_id") `);
        await queryRunner.query(`CREATE TABLE "gift_distributions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "gift_id" uuid NOT NULL, "quantity" integer NOT NULL, "recipient" text NOT NULL, "distributed_on" date NOT NULL, "note" text, "user_id" uuid, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_89da54da2275052104a51b82e67" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6df82fbcb8c709b1433f68efdf" ON "gift_distributions"  ("gift_id") `);
        await queryRunner.query(`ALTER TABLE "donations" ADD CONSTRAINT "FK_6d627a82b263d4ad02bd2255930" FOREIGN KEY ("donor_id") REFERENCES "donors"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "donation_events" ADD CONSTRAINT "FK_8714884f52882b334570acdfb6b" FOREIGN KEY ("donation_id") REFERENCES "donations"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "gifts" ADD CONSTRAINT "FK_7bbf5914330e19a2766cdede834" FOREIGN KEY ("donor_id") REFERENCES "donors"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "gift_events" ADD CONSTRAINT "FK_5b15e2d0ff9dc164709b50e8fcc" FOREIGN KEY ("gift_id") REFERENCES "gifts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "gift_distributions" ADD CONSTRAINT "FK_6df82fbcb8c709b1433f68efdfe" FOREIGN KEY ("gift_id") REFERENCES "gifts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "gift_distributions" DROP CONSTRAINT "FK_6df82fbcb8c709b1433f68efdfe"`);
        await queryRunner.query(`ALTER TABLE "gift_events" DROP CONSTRAINT "FK_5b15e2d0ff9dc164709b50e8fcc"`);
        await queryRunner.query(`ALTER TABLE "gifts" DROP CONSTRAINT "FK_7bbf5914330e19a2766cdede834"`);
        await queryRunner.query(`ALTER TABLE "donation_events" DROP CONSTRAINT "FK_8714884f52882b334570acdfb6b"`);
        await queryRunner.query(`ALTER TABLE "donations" DROP CONSTRAINT "FK_6d627a82b263d4ad02bd2255930"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6df82fbcb8c709b1433f68efdf"`);
        await queryRunner.query(`DROP TABLE "gift_distributions"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5b15e2d0ff9dc164709b50e8fc"`);
        await queryRunner.query(`DROP TABLE "gift_events"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_db8200010c70d98bc0679c09a0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_49e9ab6e4a6b6deacd88600989"`);
        await queryRunner.query(`DROP TABLE "gifts"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_92f5d3a7779be163cbea7916c6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1ce34a3c9fd97cd56bcb734ca9"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8714884f52882b334570acdfb6"`);
        await queryRunner.query(`DROP TABLE "donation_events"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fd2cebfdc156ce2b1e2bdf2b1f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_45df7bb2a2e7435cb4647392cc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2d886169bfd096d9d2d120518b"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2749a600c1ac56773806de510c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_886502829ac274e30af4eb505c"`);
        await queryRunner.query(`DROP TABLE "donations"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9243641c431b745a6fc60d6856"`);
        await queryRunner.query(`DROP TABLE "donors"`);
        await queryRunner.query(`DROP SEQUENCE IF EXISTS "receipt_number_seq"`);
    }

}
