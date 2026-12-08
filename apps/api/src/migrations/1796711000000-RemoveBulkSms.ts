import type { MigrationInterface, QueryRunner } from "typeorm";
import { Sms1796709583236 } from "./1796709583236-Sms";

/** Bulk SMS moved out of this platform (handled by another team). Down restores the tables. */
export class RemoveBulkSms1796711000000 implements MigrationInterface {
  name = "RemoveBulkSms1796711000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ["sms_messages", "sms_campaigns", "sms_templates", "sms_group_members", "sms_groups", "sms_contacts"]) {
      await queryRunner.query(`DROP TABLE IF EXISTS "${table}" CASCADE`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await new Sms1796709583236().up(queryRunner);
  }
}
