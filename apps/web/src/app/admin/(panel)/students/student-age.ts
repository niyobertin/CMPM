import type { StudentRow } from "@/lib/api-types";

/** Age helpers for child profiles. A plain module (no "use client"), so server pages and client tables can both use it. */

/** Age today from the full date of birth, else the birth year; null when neither is known. */
export function ageOf(s: Pick<StudentRow, "dateOfBirth" | "birthYear">, today = new Date()): number | null {
  if (s.dateOfBirth) {
    const [year, month, day] = s.dateOfBirth.split("-").map(Number);
    const birthdayPassed = today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
    return today.getFullYear() - year - (birthdayPassed ? 0 : 1);
  }
  return s.birthYear ? today.getFullYear() - s.birthYear : null;
}

/** A date of birth (YYYY-MM-DD) as "21 May 2014", with no time of day. */
export function birthDateText(dateOfBirth: string): string {
  return new Date(`${dateOfBirth}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}
