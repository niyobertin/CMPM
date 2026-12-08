import { Column, Entity, Index, PrimaryColumn } from "typeorm";
import { CreatedAt } from "./columns";

/**
 * Passwordless access for donors to the sponsor portal. `id` is the SHA-256 of the token.
 * "login" tokens come by email, last 30 minutes and work once; "session" tokens last 30 days.
 */
@Entity("sponsor_tokens")
export class SponsorToken {
  @PrimaryColumn({ type: "text" }) id: string;
  @Index() @Column({ type: "text" }) email: string;
  @Column({ type: "text" }) kind: "login" | "session";
  @Column({ name: "expires_at", type: "timestamptz" }) expiresAt: Date;
  @Column({ name: "used_at", type: "timestamptz", nullable: true }) usedAt: Date | null;
  @CreatedAt() createdAt: Date;
}
