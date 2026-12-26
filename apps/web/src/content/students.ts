import type { FundingStatus } from "@cmp/shared/sponsorship";
import { cacheLife, cacheTag } from "next/cache";
import { api, ApiError, hasApi } from "@/lib/api";

export type PublicStudent = {
  id: string;
  code: string;
  /** The full name; the school and family details are never sent to the public. */
  fullName: string;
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
  funding: { received: number; donations: number; status: FundingStatus; available: boolean };
  updates: { id: string; title: string; body: string; createdAt: string }[];
};

export const studentTag = (code: string) => `student:${code}`;

/** A published child profile. Cached for a few minutes so shared links stay fast; staff edits refresh it at once. */
export async function getPublicStudent(code: string): Promise<PublicStudent | null> {
  "use cache";
  cacheTag(studentTag(code));
  cacheTag(studentsTag);
  cacheLife(listLife);
  if (!hasApi() || !/^[a-z0-9]{6,20}$/.test(code)) return null;
  try {
    return await api<PublicStudent>(`/students/${code}`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export type StudentCard = Pick<PublicStudent, "id" | "code" | "fullName" | "age" | "className" | "location" | "background" | "goalMinor" | "photoUrl" | "funding">;

export const studentsTag = "students";

/** Short enough that a payment confirmed by a provider shows within a minute; staff edits refresh at once. */
const listLife = { stale: 30, revalidate: 30, expire: 3600 };
/** After a failed read: try again almost at once, so an API restart never leaves the list empty for long. */
const retryLife = { stale: 30, revalidate: 5, expire: 300 };

/** Published children still open to sponsorship (those with nothing received first). */
export async function getPublicStudents(): Promise<StudentCard[]> {
  "use cache";
  cacheTag(studentsTag);
  if (!hasApi()) {
    cacheLife(retryLife);
    return [];
  }
  try {
    const students = await api<StudentCard[]>("/students");
    cacheLife(listLife);
    return students;
  } catch (error) {
    console.error("Could not load the children list", error);
    cacheLife(retryLife);
    return [];
  }
}
