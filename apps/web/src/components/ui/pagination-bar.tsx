"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { fill } from "@/lib/fill";
import { pageCount, pageSizes, pageSlots } from "@/lib/pagination";
import { Select } from "./select";

export type PaginationLabels = {
  /** "Showing {from}–{to} of {total}" */
  showing: string;
  perPage: string;
  previous: string;
  next: string;
  /** "Page {page} of {pages}" */
  pageOf: string;
  pages: string;
};

export const englishPaginationLabels: PaginationLabels = {
  showing: "Showing {from}–{to} of {total}",
  perPage: "Per page",
  previous: "Previous",
  next: "Next",
  pageOf: "Page {page} of {pages}",
  pages: "Pages",
};

export type PaginationBarProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageSize: (size: number) => void;
  /** Address of a page (links work without JavaScript), or… */
  hrefFor?: (page: number) => string;
  /** …a click handler for lists paged in the browser. */
  onPage?: (page: number) => void;
  labels?: PaginationLabels;
  tone?: "admin" | "site";
  /** The per-page choices (default 10, 20, 50, 100). */
  sizes?: readonly number[];
  className?: string;
};

/**
 * "Showing 21–40 of 312", a per-page choice and page buttons ("1 … 4 5 6 … 16").
 * Phones get previous/next with "Page 2 of 16" instead of the number row.
 * Hidden when the list is shorter than the smallest page size.
 */
export function PaginationBar({ page, pageSize, total, onPageSize, hrefFor, onPage, labels = englishPaginationLabels, tone = "admin", sizes = pageSizes, className }: PaginationBarProps) {
  if (total <= sizes[0]) return null;
  const pages = pageCount(total, pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const go = { hrefFor, onPage };
  return (
    <nav aria-label={labels.pages} className={cn("mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-ink-600", tone === "admin" ? "text-body" : "text-sm", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p aria-live="polite" className="tabular-nums">{fill(labels.showing, { from, to, total })}</p>
        <label className="flex items-center gap-2">
          <span className="whitespace-nowrap">{labels.perPage}</span>
          <Select aria-label={labels.perPage} value={String(pageSize)} className="w-24" options={sizes.map((s) => ({ value: String(s), label: String(s) }))} onChange={(v) => onPageSize(Number(v))} />
        </label>
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <PageButton target={page - 1} disabled={page === 1} go={go} label={labels.previous}><ChevronLeft className="size-4" aria-hidden /></PageButton>
          <span className="px-2 whitespace-nowrap tabular-nums sm:hidden">{fill(labels.pageOf, { page, pages })}</span>
          <ol className="hidden items-center gap-1 sm:flex">
            {pageSlots(page, pages).map((slot, i) => (
              <li key={slot === "gap" ? `gap-${i}` : slot}>
                {slot === "gap" ? <span className="px-1 text-ink-400">…</span> : <PageButton target={slot} isCurrent={slot === page} go={go} label={fill(labels.pageOf, { page: slot, pages })}>{slot}</PageButton>}
              </li>
            ))}
          </ol>
          <PageButton target={page + 1} disabled={page === pages} go={go} label={labels.next}><ChevronRight className="size-4" aria-hidden /></PageButton>
        </div>
      )}
    </nav>
  );
}

type PageButtonProps = {
  target: number;
  go: Pick<PaginationBarProps, "hrefFor" | "onPage">;
  label: string;
  isCurrent?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
};

const buttonClass = "grid h-9 min-w-9 place-items-center rounded-lg border px-2 font-semibold tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none";

function PageButton({ target, go, label, isCurrent, disabled, children }: PageButtonProps) {
  const className = cn(buttonClass, isCurrent ? "border-brand-700 bg-brand-700 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-brand-500 hover:text-brand-700");
  if (disabled) return <span aria-disabled className={cn(buttonClass, "border-ink-100 text-ink-300")}><span className="sr-only">{label}</span>{children}</span>;
  if (go.hrefFor) return <Link href={go.hrefFor(target)} aria-label={label} aria-current={isCurrent ? "page" : undefined} className={className}>{children}</Link>;
  return <button type="button" onClick={() => go.onPage?.(target)} aria-label={label} aria-current={isCurrent ? "page" : undefined} className={className}>{children}</button>;
}
