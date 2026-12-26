import type { DonationStatus, DonorType, Frequency, GiftStatus, PaymentMethod } from "@cmp/shared/enums";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { CreatedAt, UpdatedAt, UuidPk } from "./columns";

@Entity("donors")
export class Donor {
  @UuidPk() id: string;
  @Column({ type: "text", default: "individual" }) type: DonorType;
  @Column({ type: "text" }) name: string;
  @Column({ type: "text", nullable: true }) organization: string | null;
  @Index() @Column({ type: "text", nullable: true }) email: string | null;
  @Column({ type: "text", nullable: true }) phone: string | null;
  @Column({ type: "text", nullable: true }) country: string | null;
  @Column({ type: "text" }) locale: string;
  /** Set when this donor is also a sponsor profile (registered or guest). */
  @Index() @Column({ name: "is_sponsor", type: "boolean", default: false }) isSponsor: boolean;
  /** Optional link to the sponsor portal account that owns this profile. */
  @Index() @Column({ name: "sponsor_account_id", type: "uuid", nullable: true }) sponsorAccountId: string | null;
  /** Archived profiles stay in the records (financial history is never deleted). */
  @Column({ name: "archived_at", type: "timestamptz", nullable: true }) archivedAt: Date | null;
  @Column({ type: "text", nullable: true }) notes: string | null;
  @CreatedAt() createdAt: Date;
}

/** One monetary gift. Amounts are in the smallest unit (francs for RWF, cents for USD). */
@Entity("donations")
@Index(["provider", "providerReference"], { unique: true })
export class Donation {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) reference: string;
  @Column({ name: "donor_id", type: "uuid" }) donorId: string;
  @ManyToOne(() => Donor) @JoinColumn({ name: "donor_id" }) donor: Donor;
  @Column({ name: "amount_minor", type: "integer" }) amountMinor: number;
  @Column({ type: "text" }) currency: string;
  @Column({ type: "text" }) purpose: string;
  @Column({ name: "campaign_slug", type: "text", nullable: true }) campaignSlug: string | null;
  /** Set when the gift is for one sponsored student (CMPM-15). */
  @Index() @Column({ name: "student_id", type: "uuid", nullable: true }) studentId: string | null;
  /** The sponsorship agreement this gift pays toward, when the gift is for a child. */
  @Index() @Column({ name: "sponsorship_id", type: "uuid", nullable: true }) sponsorshipId: string | null;
  /** Stripe subscription (monthly card gifts): every renewal invoice becomes its own donation row. */
  @Index() @Column({ name: "subscription_id", type: "text", nullable: true }) subscriptionId: string | null;
  @Column({ type: "text", default: "once" }) frequency: Frequency;
  @Column({ type: "boolean", default: false }) anonymous: boolean;
  @Column({ type: "text" }) method: PaymentMethod;
  @Index() @Column({ type: "text", default: "pending" }) status: DonationStatus;
  @Column({ type: "text" }) provider: string;
  @Column({ name: "provider_reference", type: "text", nullable: true }) providerReference: string | null;
  @Column({ name: "payer_phone", type: "text", nullable: true }) payerPhone: string | null;
  /** ISO country of the mobile money number (RW, UG…); null for cards. */
  @Column({ name: "payer_country", type: "text", nullable: true }) payerCountry: string | null;
  @Column({ type: "text", nullable: true }) message: string | null;
  @Column({ type: "text" }) locale: string;
  @Column({ name: "receipt_number", type: "integer", nullable: true }) receiptNumber: number | null;
  /** Made through the payment simulator: never real money. */
  @Column({ name: "is_test", type: "boolean", default: false }) isTest: boolean;
  @Column({ name: "confirmed_at", type: "timestamptz", nullable: true }) confirmedAt: Date | null;
  /** The staff member who approved or rejected (or manually changed) this payment, and when. */
  @Column({ name: "reviewed_by", type: "uuid", nullable: true }) reviewedBy: string | null;
  @Column({ name: "reviewed_at", type: "timestamptz", nullable: true }) reviewedAt: Date | null;
  @Column({ name: "rejection_reason", type: "text", nullable: true }) rejectionReason: string | null;
  @Index() @CreatedAt() createdAt: Date;
  @UpdatedAt() updatedAt: Date;
}

/** Every status change of a donation and what caused it. */
@Entity("donation_events")
export class DonationEvent {
  @Column({ type: "bigint", primary: true, generated: "increment" }) id: string;
  @Index() @Column({ name: "donation_id", type: "uuid" }) donationId: string;
  @ManyToOne(() => Donation, { onDelete: "CASCADE" }) @JoinColumn({ name: "donation_id" }) donation: Donation;
  @Column({ type: "text" }) status: DonationStatus;
  @Column({ type: "text" }) source: string;
  @Column({ type: "text", nullable: true }) note: string | null;
  @Column({ name: "user_id", type: "uuid", nullable: true }) userId: string | null;
  @CreatedAt() createdAt: Date;
}

/** Emails/SMS waiting to be sent. `dedupeKey` guarantees one message per event. */
@Entity("notifications")
export class Notification {
  @UuidPk() id: string;
  @Column({ type: "text" }) channel: "email" | "sms";
  @Column({ type: "text" }) kind: string;
  @Index({ unique: true }) @Column({ name: "dedupe_key", type: "text" }) dedupeKey: string;
  @Column({ type: "text" }) recipient: string;
  @Column({ type: "jsonb" }) payload: Record<string, unknown>;
  @Index() @Column({ type: "text", default: "queued" }) status: "queued" | "sending" | "sent" | "failed" | "dead" | "skipped";
  @Column({ type: "integer", default: 0 }) attempts: number;
  @Column({ name: "last_error", type: "text", nullable: true }) lastError: string | null;
  @CreatedAt() createdAt: Date;
  @Column({ name: "sent_at", type: "timestamptz", nullable: true }) sentAt: Date | null;
  /** Not retried before this time (exponential backoff). Null = due now. */
  @Column({ name: "next_attempt_at", type: "timestamptz", nullable: true }) nextAttemptAt: Date | null;
  /** Set while a worker holds the message; a stale lock means the worker died and the job is recovered. */
  @Column({ name: "locked_at", type: "timestamptz", nullable: true }) lockedAt: Date | null;
  @Column({ type: "text", nullable: true }) category: string | null;
}

/** In-kind gift (CMPM-10). Estimated values are never counted as cash. */
@Entity("gifts")
export class Gift {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) reference: string;
  @Column({ name: "donor_id", type: "uuid" }) donorId: string;
  @ManyToOne(() => Donor) @JoinColumn({ name: "donor_id" }) donor: Donor;
  @Column({ type: "text" }) category: string;
  @Column({ type: "text" }) description: string;
  @Column({ type: "integer" }) quantity: number;
  @Column({ type: "text" }) unit: string;
  @Column({ name: "estimated_value_minor", type: "integer", nullable: true }) estimatedValueMinor: number | null;
  @Column({ type: "text", default: "RWF" }) currency: string;
  @Column({ name: "intended_for", type: "text", nullable: true }) intendedFor: string | null;
  @Column({ type: "text" }) delivery: string;
  @Index() @Column({ type: "text", default: "offered" }) status: GiftStatus;
  @Column({ name: "received_quantity", type: "integer", default: 0 }) receivedQuantity: number;
  @Column({ name: "received_at", type: "timestamptz", nullable: true }) receivedAt: Date | null;
  @Column({ type: "text" }) locale: string;
  @CreatedAt() createdAt: Date;
  @UpdatedAt() updatedAt: Date;
}

@Entity("gift_events")
export class GiftEvent {
  @Column({ type: "bigint", primary: true, generated: "increment" }) id: string;
  @Index() @Column({ name: "gift_id", type: "uuid" }) giftId: string;
  @ManyToOne(() => Gift, { onDelete: "CASCADE" }) @JoinColumn({ name: "gift_id" }) gift: Gift;
  @Column({ type: "text" }) status: GiftStatus;
  @Column({ type: "text", nullable: true }) note: string | null;
  @Column({ name: "user_id", type: "uuid", nullable: true }) userId: string | null;
  @CreatedAt() createdAt: Date;
}

@Entity("gift_distributions")
export class GiftDistribution {
  @UuidPk() id: string;
  @Index() @Column({ name: "gift_id", type: "uuid" }) giftId: string;
  @ManyToOne(() => Gift, { onDelete: "CASCADE" }) @JoinColumn({ name: "gift_id" }) gift: Gift;
  @Column({ type: "integer" }) quantity: number;
  @Column({ type: "text" }) recipient: string;
  @Column({ name: "distributed_on", type: "date" }) distributedOn: string;
  @Column({ type: "text", nullable: true }) note: string | null;
  @Column({ name: "user_id", type: "uuid", nullable: true }) userId: string | null;
  @CreatedAt() createdAt: Date;
}
