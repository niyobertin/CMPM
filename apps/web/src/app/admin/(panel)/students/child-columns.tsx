import { Clock, FileText, Gamepad2, HeartHandshake, MapPin, UserPlus, Utensils } from "lucide-react";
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

const statusIcon = { needs_sponsor: UserPlus, partial: Clock, funded: HeartHandshake } as const;

export function SponsorshipBadge({ status }: { status: FundingStatus }) {
  const Icon = statusIcon[status];
  return (
    <span title={status === "partial" ? "Partly funded" : undefined} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap", tone[status])}>
      <Icon className="size-3.5" aria-hidden />{sponsorshipLabel[status]}
    </span>
  );
}

const cssColours = new Set(["red", "blue", "green", "yellow", "orange", "purple", "pink", "black", "white", "brown", "gray", "grey", "violet", "gold", "silver", "teal", "cyan", "navy", "maroon"]);

/** A dot in the colour the child named, when it is a colour a browser knows; otherwise just the text. */
function ColourCell({ value }: { value: string }) {
  if (!value) return <span className="text-ink-300">—</span>;
  const known = cssColours.has(value.trim().toLowerCase());
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className="size-3.5 shrink-0 rounded-full border border-ink-200" style={known ? { backgroundColor: value.trim().toLowerCase() } : undefined} />
      <span className="line-clamp-2">{value}</span>
    </span>
  );
}

function IconText({ icon: Icon, value }: { icon: typeof MapPin; value: string }) {
  if (!value) return <span className="text-ink-300">—</span>;
  return <span title={value} className="inline-flex items-start gap-1.5"><Icon className="mt-0.5 size-3.5 shrink-0 text-ink-500" aria-hidden /><span className="line-clamp-2 break-words">{value}</span></span>;
}

/** Family information is long, so the table shows a document icon; hover or focus it to read the text. */
function FamilyCell({ value }: { value: string }) {
  if (!value) return <span className="text-ink-300">—</span>;
  return <span tabIndex={0} title={value} aria-label={`Family information: ${value}`} className="inline-grid size-7 place-items-center rounded-md text-ink-600 hover:bg-ink-100 focus-visible:ring-2 focus-visible:ring-brand-500"><FileText className="size-[18px]" aria-hidden /></span>;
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
  { id: "photo", label: "Photo", width: "w-[72px] min-w-[72px]", render: (s) => <Avatar name={s.fullName} photoUrl={s.photoUrl} size={48} /> },
  { id: "name", label: "Name", width: "w-36 min-w-36", render: (s) => <Link href={`/admin/students/${s.code}`} className="line-clamp-2 text-[13px] font-bold text-ink-900 hover:text-brand-700 hover:underline">{s.fullName}</Link>, text: (s) => s.fullName },
  { id: "age", label: "Age", width: "w-14 min-w-14", text: (s) => String(ageOf(s) ?? "") },
  { id: "born", label: "Born", width: "w-20 min-w-20", text: born },
  { id: "gender", label: "Gender", width: "w-16 min-w-16", text: (s) => genderText[s.gender] ?? "" },
  { id: "school", label: "School", width: "w-28 min-w-28", text: (s) => s.school },
  { id: "grade", label: "Grade", width: "w-14 min-w-14", text: (s) => s.className },
  { id: "location", label: "Location", width: "w-24 min-w-24", render: (s) => <IconText icon={MapPin} value={s.location} /> },
  { id: "father", label: "Father", width: "w-28 min-w-28", text: (s) => s.fatherName },
  { id: "mother", label: "Mother", width: "w-28 min-w-28", text: (s) => s.motherName },
  { id: "siblings", label: "Siblings", width: "w-16 min-w-16", text: (s) => (s.siblings === null ? "" : String(s.siblings)) },
  { id: "family", label: "Family info", width: "w-16 min-w-16", render: (s) => <FamilyCell value={s.familyInfo} /> },
  { id: "subject", label: "Favorite subject", width: "w-24 min-w-24", text: (s) => s.favoriteSubject },
  { id: "colour", label: "Favorite colour", width: "w-24 min-w-24", render: (s) => <ColourCell value={s.favoriteColour} /> },
  { id: "food", label: "Favorite food", width: "w-24 min-w-24", render: (s) => <IconText icon={Utensils} value={s.favoriteFood} /> },
  { id: "game", label: "Favorite game", width: "w-24 min-w-24", render: (s) => <IconText icon={Gamepad2} value={s.favoriteGame} /> },
  { id: "dream", label: "Dream", width: "w-24 min-w-24", text: (s) => s.dream },
  { id: "sponsorship", label: "Sponsorship", width: "w-32 min-w-32", render: (s) => <SponsorshipBadge status={s.funding.status} /> },
];

/** Columns that can be hidden; Photo and Name are always shown so a row stays recognisable. */
export const toggleableColumns = [...childColumns.filter((c) => c.id !== "photo" && c.id !== "name").map(({ id, label }) => ({ id, label })), { id: "visibility", label: "Visibility" }];
