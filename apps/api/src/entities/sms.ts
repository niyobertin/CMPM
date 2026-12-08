import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { CreatedAt, UpdatedAt, UuidPk } from "./columns";

/** A phone number staff may message (CMPM-18). `phone` is normalised to 2507XXXXXXXX. */
@Entity("sms_contacts")
export class SmsContact {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) phone: string;
  @Column({ type: "text", default: "" }) name: string;
  @Column({ type: "text", default: "rw" }) locale: string;
  /** Asked not to receive messages: never included in a send. */
  @Column({ name: "opted_out", type: "boolean", default: false }) optedOut: boolean;
  @CreatedAt() createdAt: Date;
}

@Entity("sms_groups")
export class SmsGroup {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) name: string;
  @Column({ type: "text", default: "" }) description: string;
  @CreatedAt() createdAt: Date;
}

@Entity("sms_group_members")
export class SmsGroupMember {
  @PrimaryColumn({ name: "group_id", type: "uuid" }) groupId: string;
  @PrimaryColumn({ name: "contact_id", type: "uuid" }) contactId: string;
  @ManyToOne(() => SmsGroup, { onDelete: "CASCADE" }) @JoinColumn({ name: "group_id" }) group: SmsGroup;
  @ManyToOne(() => SmsContact, { onDelete: "CASCADE" }) @JoinColumn({ name: "contact_id" }) contact: SmsContact;
}

@Entity("sms_templates")
export class SmsTemplate {
  @UuidPk() id: string;
  @Column({ type: "text" }) name: string;
  /** May contain {name}, replaced with each contact's name. */
  @Column({ type: "text" }) body: string;
  @CreatedAt() createdAt: Date;
}

export type CampaignStatus = "draft" | "sending" | "sent";

@Entity("sms_campaigns")
export class SmsCampaign {
  @UuidPk() id: string;
  @Column({ type: "text" }) title: string;
  @Column({ name: "group_id", type: "uuid", nullable: true }) groupId: string | null;
  @Column({ type: "text" }) body: string;
  @Column({ name: "sender_id", type: "text" }) senderId: string;
  @Column({ type: "text", default: "draft" }) status: CampaignStatus;
  @Column({ type: "text" }) provider: string;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
  @Column({ name: "sent_at", type: "timestamptz", nullable: true }) sentAt: Date | null;
}

export type SmsStatus = "queued" | "sent" | "delivered" | "failed";

/** One message to one contact, with its delivery state. */
@Entity("sms_messages")
export class SmsMessage {
  @UuidPk() id: string;
  @Index() @Column({ name: "campaign_id", type: "uuid" }) campaignId: string;
  @ManyToOne(() => SmsCampaign, { onDelete: "CASCADE" }) @JoinColumn({ name: "campaign_id" }) campaign: SmsCampaign;
  @Column({ name: "contact_id", type: "uuid", nullable: true }) contactId: string | null;
  @Column({ type: "text" }) phone: string;
  @Column({ type: "text" }) body: string;
  @Index() @Column({ type: "text", default: "queued" }) status: SmsStatus;
  @Index() @Column({ name: "provider_message_id", type: "text", nullable: true }) providerMessageId: string | null;
  @Column({ type: "text", nullable: true }) error: string | null;
  @UpdatedAt() updatedAt: Date;
}
