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

const dash = (value: string | number | null | undefined) => (value === null || value === undefined || value === "" ? "—" : value);
const born = (s: StudentRow) => (s.dateOfBirth ? new Date(`${s.dateOfBirth}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : s.birthYear ? String(s.birthYear) : "—");
const genderText: Record<string, string> = { F: "Female", M: "Male" };

/** Every column of the profiles table, in order. */
export const childColumns = ["Child", "Age", "Born", "Gender", "School", "Grade", "Location", "Father", "Mother", "Siblings", "Family information", "Favorite subject", "Favorite colour", "Favorite food", "Favorite game", "Dream", "Status", "Funding progress"] as const;

/** One child in the profiles table, with everything staff recorded about them. */
export function ChildRow({ student: s, n }: { student: StudentRow; n: number }) {
  const href = `/admin/students/${s.code}`;
  const age = ageOf(s);
  const cell = "px-4 py-3 text-ink-700";
  return (
    <tr className="group">
      <td className="w-10 px-4 py-3 text-caption font-semibold text-ink-400 tabular-nums">{n}</td>
      <td className="sticky left-0 z-[1] bg-white px-4 py-3 group-hover:bg-ink-50/60">
        <Link href={href} className="flex items-center gap-3 font-bold text-ink-900 hover:text-brand-700">
          <Avatar name={s.fullName} photoUrl={s.photoUrl} />
          <span className="min-w-0">
            <span className="block max-w-56 truncate">{s.fullName}</span>
            <span className="block text-caption font-normal text-ink-400">{s.code}</span>
          </span>
        </Link>
      </td>
      <td className={cell}>{dash(age)}</td>
      <td className={cell}>{born(s)}</td>
      <td className={cell}>{dash(genderText[s.gender])}</td>
      <td className={cell}>{dash(s.school)}</td>
      <td className={cell}>{dash(s.className)}</td>
      <td className={cell}>{dash(s.location)}</td>
      <td className={cell}>{dash(s.fatherName)}</td>
      <td className={cell}>{dash(s.motherName)}</td>
      <td className={cell}>{dash(s.siblings)}</td>
      <td className={`${cell} max-w-72 truncate`} title={s.familyInfo}>{dash(s.familyInfo)}</td>
      <td className={cell}>{dash(s.favoriteSubject)}</td>
      <td className={cell}>{dash(s.favoriteColour)}</td>
      <td className={cell}>{dash(s.favoriteFood)}</td>
      <td className={cell}>{dash(s.favoriteGame)}</td>
      <td className={cell}>{dash(s.dream)}</td>
      <td className="px-4 py-3">
        <span className={cn("inline-flex rounded-full px-3 py-1 text-caption font-semibold whitespace-nowrap", statusTone[s.funding.status])}>{statusText[s.funding.status]}</span>
      </td>
      <td className="px-4 py-3">
        <p className="text-ink-700 tabular-nums whitespace-nowrap">{formatMoney(s.goalMinor, "USD")} <span className="text-caption text-ink-500">/ month</span></p>
        <p className="text-caption text-ink-500 tabular-nums">{formatMoney(s.funding.received, "USD")} received</p>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-3">
          <VisibilityToggle id={s.id} code={s.code} published={s.published} canWrite />
          <Link href={href} className={buttonStyles({ variant: "outline", size: "sm" })}>View details</Link>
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
    <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-ink-100 text-body font-bold text-ink-700">
      {photoUrl ? <Image src={photoUrl} alt="" fill sizes="44px" className="object-cover" /> : initials(name)}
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
    <button type="button" onClick={copy} aria-label="Copy public link" title="Copy public link" className="grid size-9 place-items-center rounded-lg text-ink-600 hover:bg-ink-50">
      {copied ? <Check className="size-5 text-success" aria-hidden /> : <Copy className="size-5" aria-hidden />}
    </button>
  );
}
