import type { Role } from "@cmp/shared/enums";
import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { CreatedAt, UuidPk } from "./columns";

@Entity("users")
export class User {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) email: string;
  @Column({ type: "text" }) name: string;
  @Column({ type: "text", default: "editor" }) role: Role;
  @Column({ name: "password_hash", type: "text", select: false }) passwordHash: string;
  @Column({ type: "text", nullable: true }) phone: string | null;
  @Column({ name: "job_title", type: "text", nullable: true }) jobTitle: string | null;
  @Column({ type: "boolean", default: true }) active: boolean;
  @Column({ name: "last_login_at", type: "timestamptz", nullable: true }) lastLoginAt: Date | null;
  /** Set when an administrator chose or generated the password: at sign-in they are offered a new one. */
  @Column({ name: "password_temporary", type: "boolean", default: false }) passwordTemporary: boolean;
  /** A removed account can't sign in and is not listed; it stays so the history keeps the person's name. */
  @Column({ name: "removed_at", type: "timestamptz", nullable: true }) removedAt: Date | null;
  @CreatedAt() createdAt: Date;
}

/** Server-side session. `id` is the SHA-256 of the bearer token, never the token itself. */
@Entity("sessions")
export class Session {
  @PrimaryColumn({ type: "text" }) id: string;
  @Index() @Column({ name: "user_id", type: "uuid" }) userId: string;
  @ManyToOne(() => User, { onDelete: "CASCADE" }) @JoinColumn({ name: "user_id" }) user: User;
  @Column({ name: "expires_at", type: "timestamptz" }) expiresAt: Date;
  @Column({ name: "last_seen_at", type: "timestamptz", default: () => "now()" }) lastSeenAt: Date;
  @CreatedAt() createdAt: Date;
}

/** A sign-in waiting for its emailed code. `id` is the SHA-256 of the challenge the browser holds. */
@Entity("staff_otps")
export class StaffOtp {
  @PrimaryColumn({ type: "text" }) id: string;
  @Index() @Column({ name: "user_id", type: "uuid" }) userId: string;
  @ManyToOne(() => User, { onDelete: "CASCADE" }) @JoinColumn({ name: "user_id" }) user: User;
  @Column({ name: "code_hash", type: "text" }) codeHash: string;
  @Column({ type: "integer", default: 0 }) attempts: number;
  @Column({ name: "expires_at", type: "timestamptz" }) expiresAt: Date;
  @Column({ name: "sent_at", type: "timestamptz" }) sentAt: Date;
  @Column({ name: "used_at", type: "timestamptz", nullable: true }) usedAt: Date | null;
  @CreatedAt() createdAt: Date;
}

/** An emailed "choose a new password" link. `id` is the SHA-256 of the token in the link. */
@Entity("staff_password_resets")
export class StaffPasswordReset {
  @PrimaryColumn({ type: "text" }) id: string;
  @Index() @Column({ name: "user_id", type: "uuid" }) userId: string;
  @ManyToOne(() => User, { onDelete: "CASCADE" }) @JoinColumn({ name: "user_id" }) user: User;
  @Column({ name: "expires_at", type: "timestamptz" }) expiresAt: Date;
  @Column({ name: "used_at", type: "timestamptz", nullable: true }) usedAt: Date | null;
  @CreatedAt() createdAt: Date;
}

@Entity("audit_logs")
export class AuditLog {
  @Column({ type: "bigint", primary: true, generated: "increment" }) id: string;
  @Column({ name: "user_id", type: "uuid", nullable: true }) userId: string | null;
  @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true }) @JoinColumn({ name: "user_id" }) user: User | null;
  @Column({ type: "text" }) action: string;
  @Column({ type: "text" }) entity: string;
  @Column({ name: "entity_id", type: "text", nullable: true }) entityId: string | null;
  @Column({ type: "text" }) summary: string;
  @Index() @CreatedAt() createdAt: Date;
}
