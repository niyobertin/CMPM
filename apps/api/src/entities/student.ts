import type { Need } from "@cmp/shared/sponsorship";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { CreatedAt, UpdatedAt, UuidPk } from "./columns";

/** A child who needs sponsorship (CMPM-15). Shown publicly only with guardian consent and when published. */
@Entity("students")
export class Student {
  @UuidPk() id: string;
  /** Unguessable code used in the public sponsorship link. */
  @Index({ unique: true }) @Column({ type: "text" }) code: string;
  @Column({ name: "full_name", type: "text" }) fullName: string;
  @Column({ type: "text", default: "" }) school: string;
  @Column({ name: "class_name", type: "text", default: "" }) className: string;
  @Column({ type: "text", default: "" }) location: string;
  @Column({ name: "birth_year", type: "integer", nullable: true }) birthYear: number | null;
  @Column({ type: "text", default: "" }) background: string;
  @Column({ type: "jsonb", default: () => "'[]'" }) needs: Need[];
  /** Goal in RWF (sum of needs). */
  @Column({ name: "goal_minor", type: "integer", default: 0 }) goalMinor: number;
  @Column({ name: "photo_url", type: "text", nullable: true }) photoUrl: string | null;
  @Column({ name: "photo_key", type: "text", nullable: true }) photoKey: string | null;
  @Column({ type: "boolean", default: false }) consent: boolean;
  @Index() @Column({ type: "boolean", default: false }) published: boolean;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
  @UpdatedAt() updatedAt: Date;
}

/** News about a child that sponsors see on the public page. */
@Entity("student_updates")
export class StudentUpdate {
  @UuidPk() id: string;
  @Index() @Column({ name: "student_id", type: "uuid" }) studentId: string;
  @ManyToOne(() => Student, { onDelete: "CASCADE" }) @JoinColumn({ name: "student_id" }) student: Student;
  @Column({ type: "text" }) title: string;
  @Column({ type: "text" }) body: string;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
}
