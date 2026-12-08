import { Column, Entity, Index } from "typeorm";
import { CreatedAt, UuidPk } from "./columns";

export const childMessageStatuses = ["new", "read", "delivered"] as const;
export type ChildMessageStatus = (typeof childMessageStatuses)[number];

/**
 * A letter from a sponsor to a child they support (sent from the sponsor portal).
 * Staff read it, then pass it on to the child and mark it delivered.
 */
@Entity("child_messages")
export class ChildMessage {
  @UuidPk() id: string;
  @Index() @Column({ name: "student_id", type: "uuid" }) studentId: string;
  @Index() @Column({ name: "donor_id", type: "uuid" }) donorId: string;
  @Column({ type: "text" }) subject: string;
  @Column({ type: "text" }) body: string;
  @Column({ type: "text" }) locale: string;
  @Index() @Column({ type: "text", default: "new" }) status: ChildMessageStatus;
  @Column({ name: "read_at", type: "timestamptz", nullable: true }) readAt: Date | null;
  @Column({ name: "delivered_at", type: "timestamptz", nullable: true }) deliveredAt: Date | null;
  @Column({ name: "handled_by", type: "uuid", nullable: true }) handledBy: string | null;
  @CreatedAt() createdAt: Date;
}

/** In-app notification for one staff member (the bell). `link` is a dashboard path, e.g. /admin/letters/<id>. */
@Entity("staff_notifications")
@Index(["userId", "readAt"])
export class StaffNotification {
  @UuidPk() id: string;
  @Column({ name: "user_id", type: "uuid" }) userId: string;
  @Column({ type: "text" }) kind: string;
  @Column({ type: "text" }) title: string;
  @Column({ type: "text", default: "" }) body: string;
  @Column({ type: "text" }) link: string;
  @Column({ name: "read_at", type: "timestamptz", nullable: true }) readAt: Date | null;
  @CreatedAt() createdAt: Date;
}
