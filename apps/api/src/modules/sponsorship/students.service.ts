import { randomInt } from "node:crypto";
import type { StudentInput } from "@cmp/shared/sponsorship";
import { dataSource } from "../../data-source";
import { Student } from "../../entities";
import { badRequest, notFound } from "../../lib/http";
import { committedByStudent, fundingByStudent, withStatus } from "./funding";

const students = () => dataSource.getRepository(Student);
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** 10 random characters: short enough to share, impossible to guess. */
export function newCode(): string {
  return Array.from({ length: 10 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

/** Staff enter whole US dollars; the amount is stored in cents like every other amount. */
const goalMinorOf = (monthlyAmountUsd: number) => Math.round(monthlyAmountUsd * 100);

/** A full date of birth is the more exact fact: the birth year follows it. */
const withBirthYear = <T extends { dateOfBirth: string | null; birthYear: number | null }>(profile: T): T =>
  profile.dateOfBirth ? { ...profile, birthYear: Number(profile.dateOfBirth.slice(0, 4)) } : profile;

export async function createStudent(input: StudentInput, userId: string | null): Promise<Student> {
  const { monthlyAmountUsd, ...profile } = input;
  return students().save(students().create({ ...withBirthYear(profile), published: input.published && input.consent, goalMinor: goalMinorOf(monthlyAmountUsd), code: newCode(), createdBy: userId }));
}

export async function updateStudent(id: string, input: StudentInput): Promise<Student> {
  const student = await findStudent(id);
  const { monthlyAmountUsd, ...profile } = input;
  Object.assign(student, { ...withBirthYear(profile), goalMinor: goalMinorOf(monthlyAmountUsd), published: input.published && input.consent });
  return students().save(student);
}

/** Shows or hides a child on the public site. Showing needs the guardian's consent, as everywhere else. */
export async function setPublished(id: string, published: boolean): Promise<Student> {
  const student = await findStudent(id);
  if (published && !student.consent) throw badRequest("Record the guardian's consent first (Edit profile), then show this child publicly.");
  student.published = published;
  return students().save(student);
}

export async function findStudent(id: string): Promise<Student> {
  const student = await students().findOneBy({ id });
  if (!student) throw notFound("Student not found");
  return student;
}

/** Students with how much each has received and their funding status. */
export async function studentsWithFunding(list: Student[]) {
  const ids = list.map((s) => s.id);
  const [sums, committed] = await Promise.all([fundingByStudent(ids), committedByStudent(ids)]);
  return list.map((student) => ({ ...student, funding: withStatus(student.goalMinor, sums.get(student.id), committed.get(student.id)) }));
}
