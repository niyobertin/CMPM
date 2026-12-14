import type { FundingStatus } from "@cmp/shared/sponsorship";
import { cacheLife, cacheTag } from "next/cache";
import { api, ApiError, hasApi } from "@/lib/api";

export type PublicStudent = {
  id: string;
  code: string;
  /** First name only: the API never sends a child's surname or school to the public. */
  firstName: string;
  /** Age this year, from the birth year staff entered; null when unknown. */
  age: number | null;
  className: string;
  location: string;
  background: string;
  /** What the child likes: shown with the guardian's consent. Family details never reach the public site. */
  favoriteSubject: string;
  favoriteColour: string;
  favoriteFood: string;
  favoriteGame: string;
  dream: string;
  goalMinor: number;
  photoUrl: string | null;
  funding: { received: number; donations: number; status: FundingStatus };
  updates: { id: string; title: string; body: string; createdAt: string }[];
};

export const studentTag = (code: string) => `student:${code}`;

/** A published child profile. Cached for a few minutes so shared links stay fast; staff edits refresh it at once. */
export async function getPublicStudent(code: string): Promise<PublicStudent | null> {
  "use cache";
  cacheTag(studentTag(code));
  cacheLife("minutes");
  if (!hasApi() || !/^[a-z0-9]{6,20}$/.test(code)) return null;
  try {
    return await api<PublicStudent>(`/students/${code}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export type StudentCard = Pick<PublicStudent, "id" | "code" | "firstName" | "age" | "className" | "location" | "background" | "goalMinor" | "photoUrl" | "funding">;

export const studentsTag = "students";

/** Published children for the Sponsor page (those still needing help first). */
export async function getPublicStudents(): Promise<StudentCard[]> {
  "use cache";
  cacheTag(studentsTag);
  cacheLife("minutes");
  if (!hasApi()) return [];
  return api<StudentCard[]>("/students").catch(() => []);
}
