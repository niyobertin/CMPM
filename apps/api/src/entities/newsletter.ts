import { Column, Entity } from "typeorm";
import { CreatedAt, UuidPk } from "./columns";

/** A newsletter sent to subscribers (CMPM-16). `locale` = "all" or one language. */
@Entity("newsletter_campaigns")
export class NewsletterCampaign {
  @UuidPk() id: string;
  @Column({ type: "text" }) subject: string;
  @Column({ type: "text" }) body: string;
  @Column({ type: "text", default: "all" }) locale: string;
  @Column({ type: "text", default: "sending" }) status: "sending" | "sent";
  @Column({ type: "integer", default: 0 }) recipients: number;
  @Column({ type: "integer", default: 0 }) delivered: number;
  @Column({ type: "integer", default: 0 }) failed: number;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
  @Column({ name: "sent_at", type: "timestamptz", nullable: true }) sentAt: Date | null;
}
