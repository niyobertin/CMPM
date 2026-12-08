import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { CreatedAt, UuidPk } from "./columns";

/** One payout from a provider into the bank (CMPM-12). Amounts in the smallest currency unit. */
@Entity("settlements")
export class Settlement {
  @UuidPk() id: string;
  @Column({ type: "text" }) provider: string;
  @Column({ name: "bank_reference", type: "text" }) bankReference: string;
  @Column({ name: "settled_on", type: "date" }) settledOn: string;
  @Column({ type: "text" }) currency: string;
  @Column({ name: "gross_minor", type: "integer" }) grossMinor: number;
  @Column({ name: "fees_minor", type: "integer", default: 0 }) feesMinor: number;
  @Column({ name: "net_minor", type: "integer" }) netMinor: number;
  @Column({ type: "text", default: "" }) note: string;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
}

/** A line of the provider statement; matched to a donation by provider reference or CMP reference. */
@Entity("settlement_items")
export class SettlementItem {
  @UuidPk() id: string;
  @Index() @Column({ name: "settlement_id", type: "uuid" }) settlementId: string;
  @ManyToOne(() => Settlement, { onDelete: "CASCADE" }) @JoinColumn({ name: "settlement_id" }) settlement: Settlement;
  @Index() @Column({ name: "external_reference", type: "text" }) externalReference: string;
  @Column({ name: "amount_minor", type: "integer" }) amountMinor: number;
  @Column({ name: "fee_minor", type: "integer", default: 0 }) feeMinor: number;
  @Index() @Column({ name: "donation_id", type: "uuid", nullable: true }) donationId: string | null;
}
