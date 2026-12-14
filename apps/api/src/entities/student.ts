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
  /** Full date of birth; `birthYear` is kept in step with it. */
  @Column({ name: "date_of_birth", type: "date", nullable: true }) dateOfBirth: string | null;
  /** "F", "M" or empty. Staff only. */
  @Column({ type: "text", default: "" }) gender: string;
  /** Family details: staff only, never sent to the public. */
  @Column({ name: "father_name", type: "text", default: "" }) fatherName: string;
  @Column({ name: "mother_name", type: "text", default: "" }) motherName: string;
  @Column({ type: "integer", nullable: true }) siblings: number | null;
  @Column({ name: "family_info", type: "text", default: "" }) familyInfo: string;
  /** About the child: shown on the public page with the guardian's consent. */
  @Column({ name: "favorite_subject", type: "text", default: "" }) favoriteSubject: string;
  @Column({ name: "favorite_colour", type: "text", default: "" }) favoriteColour: string;
  @Column({ name: "favorite_food", type: "text", default: "" }) favoriteFood: string;
  @Column({ name: "favorite_game", type: "text", default: "" }) favoriteGame: string;
  @Column({ type: "text", default: "" }) dream: string;
  /** Monthly sponsorship amount, in USD cents. */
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

/** Money moved from the general sponsorship fund to one child (RWF). Counts toward their funding. */
@Entity("allocations")
export class Allocation {
  @UuidPk() id: string;
  @Index() @Column({ name: "student_id", type: "uuid" }) studentId: string;
  @ManyToOne(() => Student, { onDelete: "CASCADE" }) @JoinColumn({ name: "student_id" }) student: Student;
  @Column({ name: "amount_minor", type: "integer" }) amountMinor: number;
  @Column({ type: "text" }) note: string;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
}

/** School progress for one term (staff only). */
@Entity("progress_reports")
export class ProgressReport {
  @UuidPk() id: string;
  @Index() @Column({ name: "student_id", type: "uuid" }) studentId: string;
  @ManyToOne(() => Student, { onDelete: "CASCADE" }) @JoinColumn({ name: "student_id" }) student: Student;
  @Column({ type: "text" }) term: string;
  @Column({ type: "numeric", precision: 5, scale: 2, nullable: true }) average: string | null;
  @Column({ type: "text", default: "" }) position: string;
  @Column({ type: "text", default: "" }) attendance: string;
  @Column({ type: "text", default: "" }) comment: string;
  @Column({ name: "created_by", type: "uuid", nullable: true }) createdBy: string | null;
  @CreatedAt() createdAt: Date;
}

/** Private files (report cards, consent forms). Kept in the database so they are never publicly reachable. */
@Entity("student_documents")
export class StudentDocument {
  @UuidPk() id: string;
  @Index() @Column({ name: "student_id", type: "uuid" }) studentId: string;
  @ManyToOne(() => Student, { onDelete: "CASCADE" }) @JoinColumn({ name: "student_id" }) student: Student;
  @Column({ type: "text" }) name: string;
  @Column({ type: "text" }) kind: string;
  @Column({ name: "content_type", type: "text" }) contentType: string;
  @Column({ type: "integer" }) size: number;
  @Column({ type: "bytea", select: false }) data: Buffer;
  @Column({ name: "uploaded_by", type: "uuid", nullable: true }) uploadedBy: string | null;
  @CreatedAt() createdAt: Date;
}
