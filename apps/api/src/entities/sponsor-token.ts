import { Column, Entity, Index, PrimaryColumn } from "typeorm";
import { CreatedAt } from "./columns";

/**
 * Passwordless access for donors to the sponsor portal. `id` is the SHA-256 of the token.
 * Emailed tokens ("login", "verify" = confirm a new account, "reset" = new password) last 30 minutes and work once;
 * "session" tokens last 30 days.
 */
@Entity("sponsor_tokens")
export class SponsorToken {
  @PrimaryColumn({ type: "text" }) id: string;
  @Index() @Column({ type: "text" }) email: string;
  @Column({ type: "text" }) kind: "login" | "verify" | "reset" | "link" | "session";
  @Column({ name: "expires_at", type: "timestamptz" }) expiresAt: Date;
  /** Sessions only: when it was last used. */
  @Column({ name: "last_seen_at", type: "timestamptz", default: () => "now()" }) lastSeenAt: Date;
  @Column({ name: "used_at", type: "timestamptz", nullable: true }) usedAt: Date | null;
  @CreatedAt() createdAt: Date;
}
