import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { FundingStatus } from "@cmp/shared/sponsorship";
import type { StudentRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { ageOf } from "./student-age";

/**
 * Sponsorship status as staff see it: "Available" = nothing received yet, "Pending" = partly funded,
 * "Sponsored" = monthly goal reached. These are the existing funding statuses, only renamed for the directory.
 */
export const sponsorshipLabel: Record<FundingStatus, string> = { needs_sponsor: "Available", partial: "Pending", funded: "Sponsored" };
const tone: Record<FundingStatus, string> = { needs_sponsor: "bg-sky-100 text-brand-700", partial: "bg-accent-500/10 text-accent-700", funded: "bg-success/10 text-success" };

export function SponsorshipBadge({ status }: { status: FundingStatus }) {
  return <span title={status === "partial" ? "Partly funded" : undefined} className={cn("inline-flex rounded-full px-2 py-0.5 text-caption font-semibold whitespace-nowrap", tone[status])}>{sponsorshipLabel[status]}</span>;
}

export const genderText: Record<string, string> = { F: "Female", M: "Male" };

const born = (s: StudentRow) => (s.dateOfBirth ? new Date(`${s.dateOfBirth}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : s.birthYear ? String(s.birthYear) : "");

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");

export function Avatar({ name, photoUrl, size = 32 }: { name: string; photoUrl: string | null; size?: number }) {
  return (
    <span style={{ width: size, height: size }} className="relative grid shrink-0 place-items-center overflow-hidden rounded-full bg-ink-100 text-caption font-bold text-ink-700">
      {photoUrl ? <Image src={photoUrl} alt="" fill sizes={`${size}px`} className="object-cover" /> : initials(name)}
    </span>
  );
}

export type ChildColumn = {
  id: string;
  label: string;
  /** Tailwind width classes. */
  width: string;
  /** Plain text of the cell, also used for the tooltip on clamped text. */
  text?: (s: StudentRow) => string;
  /** Custom cell, for photo, colour and status. */
  render?: (s: StudentRow) => ReactNode;
};

/** Columns after the fixed row number: photo and name are pinned, the rest can be hidden. Everything is shown by default. */
export const childColumns: ChildColumn[] = [
  { id: "photo", label: "Photo", width: "w-14 min-w-14", render: (s) => <Avatar name={s.fullName} photoUrl={s.photoUrl} /> },
  { id: "name", label: "Name", width: "w-44 min-w-44", render: (s) => <Link href={`/admin/students/${s.code}`} className="line-clamp-2 font-bold text-ink-900 hover:text-brand-700 hover:underline">{s.fullName}</Link>, text: (s) => s.fullName },
  { id: "age", label: "Age", width: "w-14 min-w-14", text: (s) => String(ageOf(s) ?? "") },
  { id: "born", label: "Born", width: "w-24 min-w-24", text: born },
  { id: "gender", label: "Gender", width: "w-20 min-w-20", text: (s) => genderText[s.gender] ?? "" },
  { id: "school", label: "School", width: "w-36 min-w-36", text: (s) => s.school },
  { id: "grade", label: "Grade", width: "w-16 min-w-16", text: (s) => s.className },
  { id: "location", label: "Location", width: "w-32 min-w-32", text: (s) => s.location },
  { id: "father", label: "Father", width: "w-36 min-w-36", text: (s) => s.fatherName },
  { id: "mother", label: "Mother", width: "w-36 min-w-36", text: (s) => s.motherName },
  { id: "siblings", label: "Siblings", width: "w-16 min-w-16", text: (s) => (s.siblings === null ? "" : String(s.siblings)) },
  { id: "family", label: "Family information", width: "w-56 min-w-56", text: (s) => s.familyInfo },
  { id: "subject", label: "Favorite subject", width: "w-28 min-w-28", text: (s) => s.favoriteSubject },
  { id: "colour", label: "Favorite colour", width: "w-28 min-w-28", text: (s) => s.favoriteColour },
  { id: "food", label: "Favorite food", width: "w-28 min-w-28", text: (s) => s.favoriteFood },
  { id: "game", label: "Favorite game", width: "w-28 min-w-28", text: (s) => s.favoriteGame },
  { id: "dream", label: "Dream", width: "w-28 min-w-28", text: (s) => s.dream },
  { id: "sponsorship", label: "Sponsorship", width: "w-28 min-w-28", render: (s) => <SponsorshipBadge status={s.funding.status} /> },
];

/** Columns that can be hidden; Photo and Name are always shown so a row stays recognisable. */
export const toggleableColumns = [...childColumns.filter((c) => c.id !== "photo" && c.id !== "name").map(({ id, label }) => ({ id, label })), { id: "visibility", label: "Visibility" }];
