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

