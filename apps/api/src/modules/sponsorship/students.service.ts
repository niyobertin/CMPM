import { randomInt } from "node:crypto";
import type { Need, StudentInput } from "@cmp/shared/sponsorship";
import { needLabels } from "@cmp/shared/sponsorship";
import { dataSource } from "../../data-source";
import { Student } from "../../entities";
import { notFound } from "../../lib/http";
import { fundingByStudent, withStatus } from "./funding";

const students = () => dataSource.getRepository(Student);
const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** 10 random characters: short enough to share, impossible to guess. */
export function newCode(): string {
  return Array.from({ length: 10 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
}

export function normalizeNeeds(needs: Need[]): Need[] {
  return needs.filter((need) => need.amount > 0).map((need) => ({ ...need, label: need.label || needLabels[need.category] }));
}

export const goalOf = (needs: Need[]) => needs.reduce((sum, need) => sum + need.amount, 0);

export async function createStudent(input: StudentInput, userId: string | null): Promise<Student> {
  const needs = normalizeNeeds(input.needs);
  return students().save(students().create({ ...input, needs, goalMinor: goalOf(needs), code: newCode(), createdBy: userId }));
}

export async function updateStudent(id: string, input: StudentInput): Promise<Student> {
  const student = await findStudent(id);
  const needs = normalizeNeeds(input.needs);
  Object.assign(student, { ...input, needs, goalMinor: goalOf(needs), published: input.published && input.consent });
  return students().save(student);
}

export async function findStudent(id: string): Promise<Student> {
  const student = await students().findOneBy({ id });
  if (!student) throw notFound("Student not found");
  return student;
}

/** Students with how much each has received and their funding status. */
export async function studentsWithFunding(list: Student[]) {
  const sums = await fundingByStudent(list.map((s) => s.id));
  return list.map((student) => ({ ...student, funding: withStatus(student.goalMinor, sums.get(student.id)) }));
}
