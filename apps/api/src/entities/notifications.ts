import { Column, Entity, Index, PrimaryColumn } from "typeorm";
import { CreatedAt, UpdatedAt, UuidPk } from "./columns";

/** In-app notification for a sponsor (portal session email). Mirrors staff_notifications; `link` is a portal path. */
@Entity("sponsor_notifications")
@Index(["email", "readAt"])
export class SponsorNotification {
  @UuidPk() id: string;
  /** Sponsors are identified by their (verified) email, as in the portal session. */
  @Column({ type: "text" }) email: string;
  @Column({ type: "text" }) kind: string;
  @Column({ type: "text", default: "system" }) category: string;
  @Column({ type: "text", default: "info" }) severity: string;
  @Column({ type: "text" }) title: string;
  @Column({ type: "text", default: "" }) body: string;
  @Column({ type: "text", default: "" }) link: string;
  @Index({ unique: true, where: "dedupe_key IS NOT NULL" }) @Column({ name: "dedupe_key", type: "text", nullable: true }) dedupeKey: string | null;
  @Column({ name: "read_at", type: "timestamptz", nullable: true }) readAt: Date | null;
  @Column({ name: "archived_at", type: "timestamptz", nullable: true }) archivedAt: Date | null;
  @CreatedAt() createdAt: Date;
}

/** One row per owner, category and channel the owner has switched on or off. Missing rows use the defaults. */
@Entity("notification_preferences")
@Index(["ownerType", "ownerId", "category", "channel"], { unique: true })
export class NotificationPreference {
  @UuidPk() id: string;
  @Column({ name: "owner_type", type: "text" }) ownerType: "staff" | "sponsor";
  /** A staff user id, or the sponsor's email. */
  @Column({ name: "owner_id", type: "text" }) ownerId: string;
  @Column({ type: "text" }) category: string;
  @Column({ type: "text" }) channel: string;
  @Column({ type: "boolean" }) enabled: boolean;
  @UpdatedAt() updatedAt: Date;
}

/** Staff-edited wording for an event's email; the built-in text is used when no row exists. */
@Entity("notification_templates")
@Index(["key", "locale"], { unique: true })
export class NotificationTemplate {
  @UuidPk() id: string;
  @Column({ type: "text" }) key: string;
  @Column({ type: "text" }) locale: string;
  @Column({ type: "text" }) subject: string;
  @Column({ type: "text" }) body: string;
  @Column({ name: "updated_by", type: "uuid", nullable: true }) updatedBy: string | null;
  @UpdatedAt() updatedAt: Date;
}

/** Every Stripe webhook event id we have handled, so a redelivered or reordered event is applied once. */
@Entity("stripe_events")
export class StripeEvent {
  @PrimaryColumn({ type: "text" }) id: string;
  @Column({ type: "text" }) type: string;
  @Column({ name: "processed_at", type: "timestamptz", nullable: true }) processedAt: Date | null;
  @CreatedAt() createdAt: Date;
}
