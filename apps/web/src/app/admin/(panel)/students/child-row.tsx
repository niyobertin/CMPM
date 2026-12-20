"use client";

import { Check, Copy } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { FundingStatus } from "@cmp/shared/sponsorship";
import { formatMoney } from "@cmp/shared/donations/config";
import { buttonStyles } from "@/components/ui/button";
import type { StudentRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import { ageOf } from "./student-age";
import { VisibilityToggle } from "./visibility-toggle";

export const statusText: Record<FundingStatus, string> = { needs_sponsor: "Needs sponsor", partial: "Partly funded", funded: "Fully funded" };
const statusTone: Record<FundingStatus, string> = { needs_sponsor: "bg-accent-500/10 text-accent-700", partial: "bg-sky-100 text-ink-800", funded: "bg-success/10 text-success" };

/** Optional profile columns, shown or hidden from the table's Columns menu. */
export const childColumnOptions = [
  { key: "age", label: "Age" },
  { key: "born", label: "Born" },
  { key: "gender", label: "Gender" },
  { key: "school", label: "School" },
  { key: "grade", label: "Grade" },
  { key: "location", label: "Location" },
  { key: "father", label: "Father" },
  { key: "mother", label: "Mother" },
  { key: "siblings", label: "Siblings" },
  { key: "family", label: "Family information" },
  { key: "subject", label: "Favorite subject" },
  { key: "colour", label: "Favorite colour" },
  { key: "food", label: "Favorite food" },
  { key: "game", label: "Favorite game" },
  { key: "dream", label: "Dream" },
] as const;

export type ChildColumnKey = (typeof childColumnOptions)[number]["key"];

/** Start with the everyday columns visible; the rest stay one click away. */
export const defaultVisibleColumns: ChildColumnKey[] = ["age", "school", "grade", "location"];

const dash = (value: string | number | null | undefined) => (value === null || value === undefined || value === "" ? "—" : value);
const born = (s: StudentRow) => (s.dateOfBirth ? new Date(`${s.dateOfBirth}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : s.birthYear ? String(s.birthYear) : "—");
const genderText: Record<string, string> = { F: "Female", M: "Male" };
const cell = "px-3 py-2.5 text-ink-700 group-hover:bg-ink-50/60";

type Props = { student: StudentRow; n: number; visible: (key: ChildColumnKey) => boolean };

/** One child in the profiles table, with the profile details staff recorded about them. */
export function ChildRow({ student: s, n, visible }: Props) {
  const href = `/admin/students/${s.code}`;
  const age = ageOf(s);
  const goal = s.goalMinor;
  const percent = goal > 0 ? Math.min(100, Math.round((s.funding.received / goal) * 100)) : 0;
  return (
    <tr className="group">
      <td className="w-10 px-3 py-2.5 text-[11px] font-semibold text-ink-400 tabular-nums">{n}</td>
      <td className="sticky left-0 z-[1] border-r border-ink-100 bg-white px-3 py-2.5 group-hover:bg-ink-50">
        <Link href={href} className="flex items-center gap-2.5 font-semibold text-ink-900 hover:text-brand-700">
          <Avatar name={s.fullName} photoUrl={s.photoUrl} />
          <span className="min-w-0">
            <span className="block max-w-48 truncate">{s.fullName}</span>
            <span className="block font-mono text-[11px] font-normal text-ink-500">{s.code}</span>
          </span>
        </Link>
      </td>
      {visible("age") && <td className={cell}>{dash(age)}</td>}
      {visible("born") && <td className={cell}>{born(s)}</td>}
      {visible("gender") && <td className={cell}>{dash(genderText[s.gender])}</td>}
      {visible("school") && <td className={cell}>{dash(s.school)}</td>}
      {visible("grade") && <td className={cell}>{dash(s.className)}</td>}
      {visible("location") && <td className={cell}>{dash(s.location)}</td>}
      {visible("father") && <td className={cell}>{dash(s.fatherName)}</td>}
      {visible("mother") && <td className={cell}>{dash(s.motherName)}</td>}
      {visible("siblings") && <td className={cell}>{dash(s.siblings)}</td>}
      {visible("family") && <td className={`${cell} max-w-64 truncate`} title={s.familyInfo}>{dash(s.familyInfo)}</td>}
      {visible("subject") && <td className={cell}>{dash(s.favoriteSubject)}</td>}
      {visible("colour") && <td className={cell}>{dash(s.favoriteColour)}</td>}
      {visible("food") && <td className={cell}>{dash(s.favoriteFood)}</td>}
      {visible("game") && <td className={cell}>{dash(s.favoriteGame)}</td>}
      {visible("dream") && <td className={`${cell} max-w-56 truncate`} title={s.dream}>{dash(s.dream)}</td>}
      <td className="px-3 py-2.5 group-hover:bg-ink-50/60">
        <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-semibold whitespace-nowrap", statusTone[s.funding.status])}>{statusText[s.funding.status]}</span>
      </td>
      <td className="px-3 py-2.5 group-hover:bg-ink-50/60">
        <div className="min-w-32">
          <p className="font-semibold text-ink-900 tabular-nums">
            {formatMoney(goal, "USD")} <span className="text-[11px] font-normal text-ink-500">/ month</span>
          </p>
          <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-ink-100" aria-hidden>
            <div className={cn("h-full rounded-full", percent >= 100 ? "bg-success" : "bg-accent-500")} style={{ width: `${percent}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-ink-500 tabular-nums">{formatMoney(s.funding.received, "USD")} received</p>
        </div>
      </td>
      <td className="sticky right-0 z-[1] border-l border-ink-100 bg-white px-3 py-2.5 group-hover:bg-ink-50">
        <div className="flex items-center justify-end gap-2">
          <VisibilityToggle id={s.id} code={s.code} published={s.published} canWrite />
          <Link href={href} className={buttonStyles({ variant: "ghost", size: "sm", className: "h-8 px-2 text-caption" })}>View</Link>
          <CopyLink code={s.code} />
        </div>
      </td>
    </tr>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

function Avatar({ name, photoUrl }: { name: string; photoUrl: string | null }) {
  return (
    <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
      {photoUrl ? <Image src={photoUrl} alt="" fill sizes="36px" className="object-cover" /> : initials(name)}
    </span>
  );
}

/** Copies the full link to the child's public page. */
function CopyLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/en/sponsor/child/${code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button type="button" onClick={copy} aria-label="Copy public link" title="Copy public link" className="grid size-8 place-items-center rounded-lg text-ink-600 hover:bg-ink-100">
      {copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
    </button>
  );
}
