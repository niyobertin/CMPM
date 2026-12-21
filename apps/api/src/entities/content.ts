import type { EntryStatus, MessageStatus } from "@cmp/shared/enums";
import type { LocalizedText } from "@cmp/shared/localized";
import { Column, Entity, Index, PrimaryColumn } from "typeorm";
import { CreatedAt, UpdatedAt, UuidPk } from "./columns";

/** Every editable content item (news, events, programmes…). `data` follows the type's definition in @cmp/shared/resources. */
@Entity("content_entries")
@Index(["type", "slug"], { unique: true })
export class ContentEntry {
  @UuidPk() id: string;
  @Column({ type: "text" }) type: string;
  @Column({ type: "text" }) slug: string;
  @Column({ type: "text", default: "draft" }) status: EntryStatus;
  @Column({ name: "sort_order", type: "integer", default: 0 }) sortOrder: number;
  @Column({ type: "jsonb" }) data: Record<string, unknown>;
  @Column({ name: "updated_by", type: "uuid", nullable: true }) updatedBy: string | null;
  /** When subscribers were emailed about this entry (events and campaigns), so it is announced only once. */
  @Column({ name: "announced_at", type: "timestamptz", nullable: true }) announcedAt: Date | null;
  @CreatedAt() createdAt: Date;
  @UpdatedAt() updatedAt: Date;
}

@Entity("media")
export class Media {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) url: string;
  /** Cloudinary public id (null for built-in images under /images). */
  @Column({ name: "storage_key", type: "text", nullable: true }) storageKey: string | null;
  @Column({ type: "jsonb" }) alt: LocalizedText;
  /** "image" (resized photo) or "video" (MP4/WebM, played in a video player). */
  @Column({ type: "text", default: "image" }) kind: "image" | "video";
  /** Thumbnail picture for a video (Cloudinary makes one); null when the player should show the first frame. */
  @Column({ name: "poster_url", type: "text", nullable: true }) posterUrl: string | null;
  @Column({ type: "integer", nullable: true }) width: number | null;
  @Column({ type: "integer", nullable: true }) height: number | null;
  @Column({ type: "integer", nullable: true }) size: number | null;
  @Column({ name: "uploaded_by", type: "uuid", nullable: true }) uploadedBy: string | null;
  @CreatedAt() createdAt: Date;
}

/** Site-wide editable values (impact figures, contact details, social links). */
@Entity("settings")
export class Setting {
  @PrimaryColumn({ type: "text" }) key: string;
  @Column({ type: "jsonb" }) value: Record<string, unknown>;
  @Column({ name: "updated_by", type: "uuid", nullable: true }) updatedBy: string | null;
  @UpdatedAt() updatedAt: Date;
}

@Entity("contact_messages")
export class ContactMessage {
  @UuidPk() id: string;
  @Column({ type: "text" }) name: string;
  @Column({ type: "text" }) email: string;
  @Column({ type: "text", nullable: true }) phone: string | null;
  @Column({ type: "text" }) subject: string;
  @Column({ type: "text" }) message: string;
  @Column({ type: "text" }) locale: string;
  @Index() @Column({ type: "text", default: "new" }) status: MessageStatus;
  @CreatedAt() createdAt: Date;
}

/** An administrator's email answer to a contact message. Delivery state lives on the linked outbox row (retried automatically). */
@Entity("contact_replies")
export class ContactReply {
  @UuidPk() id: string;
  @Index() @Column({ name: "message_id", type: "uuid" }) messageId: string;
  @Column({ name: "user_id", type: "uuid", nullable: true }) userId: string | null;
  @Column({ type: "text" }) subject: string;
  @Column({ type: "text" }) body: string;
  @Column({ type: "text" }) recipient: string;
  /** The outbox message that carries this reply; its status is the delivery status. */
  @Column({ name: "notification_id", type: "uuid", nullable: true }) notificationId: string | null;
  @CreatedAt() createdAt: Date;
}

@Entity("newsletter_subscribers")
export class NewsletterSubscriber {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) email: string;
  @Column({ type: "text" }) locale: string;
  @Column({ type: "boolean", default: true }) active: boolean;
  @CreatedAt() createdAt: Date;
}
