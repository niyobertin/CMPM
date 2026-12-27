import type { Frequency } from "@cmp/shared/enums";
import type { SponsorshipStatus } from "@cmp/shared/sponsorship-admin";
import { Column, Entity, Index } from "typeorm";
import { CreatedAt, UpdatedAt, UuidPk } from "./columns";

/**
 * A sponsorship agreement between one sponsor profile (a donor, either registered or guest)
 * and one child. Amounts are stored in explicit integer minor units with their currency.
 */
@Entity("sponsorships")
@Index(["donorId", "studentId"])
export class Sponsorship {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) reference: string;
  @Index() @Column({ name: "donor_id", type: "uuid" }) donorId: string;
  @Index() @Column({ name: "student_id", type: "uuid" }) studentId: string;
  @Column({ name: "amount_minor", type: "integer" }) amountMinor: number;
  @Column({ type: "text", default: "USD" }) currency: string;
  @Column({ type: "text", default: "monthly" }) frequency: Frequency;
  @Index() @Column({ type: "text", default: "pending" }) status: SponsorshipStatus;
  @Column({ name: "started_at", type: "timestamptz", nullable: true }) startedAt: Date | null;
  @Index() @Column({ name: "next_payment_at", type: "timestamptz", nullable: true }) nextPaymentAt: Date | null;
  @Column({ name: "last_payment_at", type: "timestamptz", nullable: true }) lastPaymentAt: Date | null;
  @Column({ name: "last_reminder_at", type: "timestamptz", nullable: true }) lastReminderAt: Date | null;
  @Column({ type: "text", nullable: true }) notes: string | null;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
  @UpdatedAt() updatedAt: Date;
}
