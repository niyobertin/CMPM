/** The filters and sort order of the staff children directory, applied here so the dashboard receives one page. */
type Child = {
  fullName: string; school: string; className: string; location: string; fatherName: string; motherName: string; dream: string; favoriteSubject: string;
  gender: string; published: boolean; createdAt: Date; dateOfBirth: string | null; birthYear: number | null; funding: { status: string };
};

const DAY = 86_400_000;

function matches(child: Child, query: Record<string, string>, now: number): boolean {
  const { q = "", status, school, grade, gender, visibility, period } = query;
  const wanted = q.trim().toLowerCase();
  const text = [child.fullName, child.school, child.className, child.location, child.fatherName, child.motherName, child.dream, child.favoriteSubject];
  const days = Number(period);
  const is = (choice: string | undefined, value: string) => !choice || choice === "all" || choice === value;
  return (
    (!wanted || text.some((value) => (value ?? "").toLowerCase().includes(wanted))) &&
    is(status, child.funding.status) && is(school, child.school) && is(grade, child.className) && is(gender, child.gender) &&
    is(visibility, child.published ? "public" : "hidden") &&
    (!days || now - child.createdAt.getTime() <= days * DAY)
  );
}

const born = (child: Child) => child.dateOfBirth ?? (child.birthYear ? `${child.birthYear}-01-01` : "");

const orders: Record<string, (a: Child, b: Child) => number> = {
  newest: (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  oldest: (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  name: (a, b) => a.fullName.localeCompare(b.fullName),
  // Youngest first: the latest date of birth leads, unknown ages go last.
  age: (a, b) => born(b).localeCompare(born(a)),
  school: (a, b) => a.school.localeCompare(b.school),
};

/** The children that pass every filter, in the chosen order. */
export function viewChildren<T extends Child>(children: T[], query: Record<string, unknown>): T[] {
  const text = Object.fromEntries(Object.entries(query).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  const now = Date.now();
  return children.filter((child) => matches(child, text, now)).sort(orders[text.sort] ?? orders.newest);
}
