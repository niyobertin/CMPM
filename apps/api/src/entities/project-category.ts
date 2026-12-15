import type { LocalizedText } from "@cmp/shared/localized";
import { Column, Entity, Index } from "typeorm";
import { CreatedAt, UpdatedAt, UuidPk } from "./columns";

/** A project category (Sponsorship, Widows…). The Projects menu and the project form both read this table. */
@Entity("project_categories")
export class ProjectCategory {
  @UuidPk() id: string;
  @Index({ unique: true }) @Column({ type: "text" }) slug: string;
  @Column({ type: "jsonb" }) name: LocalizedText;
  @Column({ name: "sort_order", type: "integer", default: 0 }) sortOrder: number;
  @Column({ type: "boolean", default: true }) active: boolean;
  @Column({ name: "updated_by", type: "uuid", nullable: true }) updatedBy: string | null;
  @CreatedAt() createdAt: Date;
  @UpdatedAt() updatedAt: Date;
}
