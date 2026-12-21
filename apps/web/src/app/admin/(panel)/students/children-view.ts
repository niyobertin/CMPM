import type { StudentRow } from "@/lib/api-types";
import { ageOf } from "./student-age";

export type View = {
  status: "all" | "funded" | "needs_sponsor" | "partial";
  query: string;
  school: string;
  grade: string;
  gender: string;
  visibility: "all" | "public" | "hidden";
  period: string;
  sort: string;
};

export const defaultView: View = { status: "all", query: "", school: "all", grade: "all", gender: "all", visibility: "all", period: "all", sort: "newest" };

export const periods = [
  { value: "all", label: "All time" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "365", label: "Last 12 months" },
];

export const sorts = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "age", label: "Youngest first" },
  { value: "school", label: "School A–Z" },
];

const DAY = 86_400_000;

function matches(s: StudentRow, v: View, now: number): boolean {
  const q = v.query.trim().toLowerCase();
  const text = !q || [s.fullName, s.school, s.className, s.location, s.fatherName, s.motherName, s.dream, s.favoriteSubject].some((x) => (x ?? "").toLowerCase().includes(q));
  const days = Number(v.period);
  return (
    text &&
    (v.status === "all" || s.funding.status === v.status) &&
    (v.school === "all" || s.school === v.school) &&
    (v.grade === "all" || s.className === v.grade) &&
    (v.gender === "all" || s.gender === v.gender) &&
    (v.visibility === "all" || (v.visibility === "public") === s.published) &&
    (v.period === "all" || !days || now - new Date(s.createdAt).getTime() <= days * DAY)
  );
}

const compare: Record<string, (a: StudentRow, b: StudentRow) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  name: (a, b) => a.fullName.localeCompare(b.fullName),
  age: (a, b) => (ageOf(a) ?? 99) - (ageOf(b) ?? 99),
  school: (a, b) => a.school.localeCompare(b.school),
};

/** The children that pass every filter, in the chosen order. */
export function applyView(students: StudentRow[], view: View): StudentRow[] {
  const now = Date.now();
  return students.filter((s) => matches(s, view, now)).sort(compare[view.sort] ?? compare.newest);
}
