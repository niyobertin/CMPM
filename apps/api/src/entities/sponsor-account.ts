import { Column, Entity, Index } from "typeorm";
import { CreatedAt, UuidPk } from "./columns";

/**
 * A sponsor's own account for the sponsor portal: email + password, or Google.
 * Gifts and children are matched by the (verified) email, so the email must be confirmed before use.
 */
@Entity("sponsor_accounts")
export class SponsorAccount {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) email: string;
  @Column({ type: "text" }) name: string;
  @Column({ name: "password_hash", type: "text", nullable: true, select: false }) passwordHash: string | null;
  @Index({ unique: true, where: "google_id IS NOT NULL" }) @Column({ name: "google_id", type: "text", nullable: true }) googleId: string | null;
  @Column({ name: "email_verified_at", type: "timestamptz", nullable: true }) emailVerifiedAt: Date | null;
  @Column({ type: "text", default: "en" }) locale: string;
  @Column({ type: "boolean", default: true }) active: boolean;
  @Column({ name: "archived_at", type: "timestamptz", nullable: true }) archivedAt: Date | null;
  @Column({ name: "last_login_at", type: "timestamptz", nullable: true }) lastLoginAt: Date | null;
  @CreatedAt() createdAt: Date;
}
