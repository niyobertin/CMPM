import type { MigrationInterface, QueryRunner } from "typeorm";

/** Replies to contact messages: who answered, what, when. Delivery status comes from the linked outbox row. Additive. */
export class ContactReplies1797700000000 implements MigrationInterface {
  name = "ContactReplies1797700000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE IF NOT EXISTS "contact_replies" (
      "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
      "message_id" uuid NOT NULL,
      "user_id" uuid,
      "subject" text NOT NULL,
      "body" text NOT NULL,
      "recipient" text NOT NULL,
      "notification_id" uuid,
      "created_at" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "PK_contact_replies" PRIMARY KEY ("id"),
      CONSTRAINT "FK_contact_replies_message" FOREIGN KEY ("message_id") REFERENCES "contact_messages"("id") ON DELETE CASCADE
    )`);
    await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_contact_replies_message" ON "contact_replies" ("message_id")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "contact_replies"`);
  }
}
