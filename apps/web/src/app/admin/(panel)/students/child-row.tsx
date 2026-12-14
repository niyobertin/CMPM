"use client";

import { EllipsisVertical } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { FundingStatus } from "@cmp/shared/sponsorship";
import { formatMoney } from "@cmp/shared/donations/config";
import { buttonStyles } from "@/components/ui/button";
import type { StudentRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";

export const statusText: Record<FundingStatus, string> = { needs_sponsor: "Needs sponsor", partial: "Partly funded", funded: "Fully funded" };
const statusTone: Record<FundingStatus, string> = { needs_sponsor: "bg-accent-500/10 text-accent-700", partial: "bg-sky-100 text-ink-800", funded: "bg-success/10 text-success" };

/** One child in the profiles table. */
export function ChildRow({ student: s, n }: { student: StudentRow; n: number }) {
  const href = `/admin/students/${s.id}`;
  return (
    <tr>
      <td className="w-10 px-4 py-3 text-caption font-semibold text-ink-400 tabular-nums">{n}</td>
      <td className="px-4 py-3">
        <Link href={href} className="flex items-center gap-3 font-bold text-ink-900 hover:text-brand-700">
          <Avatar name={s.fullName} photoUrl={s.photoUrl} />
          <span className="min-w-0">
            <span className="block truncate">{s.fullName}</span>
            {!s.published && <span className="block text-caption font-normal text-ink-400">Not public</span>}
          </span>
        </Link>
      </td>
      <td className="px-4 py-3 text-ink-700">{s.school || "—"}</td>
      <td className="px-4 py-3 text-ink-700">{s.className || "—"}</td>
      <td className="px-4 py-3">
        <span className={cn("inline-flex rounded-full px-3 py-1 text-caption font-semibold whitespace-nowrap", statusTone[s.funding.status])}>{statusText[s.funding.status]}</span>
      </td>
      <td className="w-64 px-4 py-3">
        <p className="text-ink-700 tabular-nums whitespace-nowrap">{formatMoney(s.goalMinor, "USD")} <span className="text-caption text-ink-500">/ month</span></p>
        <p className="text-caption text-ink-500 tabular-nums">{formatMoney(s.funding.received, "USD")} received</p>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center justify-end gap-1">
          <Link href={href} className={buttonStyles({ variant: "outline", size: "sm" })}>View profile</Link>
          <RowMenu code={s.code} href={href} />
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

/** The ⋮ menu: copy the child's code or open the profile in a new tab. */
function RowMenu({ code, href }: { code: string; href: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(code); setCopied(true); };
  const item = "block w-full rounded-md px-3 py-2 text-left text-body text-ink-700 hover:bg-ink-50";
  return (
    <details className="relative" onToggle={(e) => !e.currentTarget.open && setCopied(false)}>
      <summary className="grid size-9 cursor-pointer list-none place-items-center rounded-lg text-ink-600 hover:bg-ink-50 [&::-webkit-details-marker]:hidden" aria-label="More actions">
        <EllipsisVertical className="size-5" aria-hidden />
      </summary>
      <div className="absolute top-0 right-full z-10 mr-1 w-48 rounded-lg border border-ink-100 bg-white p-1 shadow-card">
        <button type="button" onClick={copy} className={item}>{copied ? "Copied" : `Copy code ${code}`}</button>
        <a href={href} target="_blank" className={item}>Open in new tab</a>
      </div>
    </details>
  );
}
