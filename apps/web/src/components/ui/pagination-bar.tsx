"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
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
  /** "{size} / page" */
  sizeOption: string;
  /** The words around the page-number box: "Go to [ ] Page". */
  goTo: string;
  page: string;
};

export const englishPaginationLabels: PaginationLabels = {
  showing: "Showing {from}–{to} of {total}",
  perPage: "Per page",
  previous: "Previous",
  next: "Next",
  pageOf: "Page {page} of {pages}",
  pages: "Pages",
  sizeOption: "{size} / page",
  goTo: "Go to",
  page: "Page",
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
 * The one pagination used everywhere: a white pill with round page numbers ("1 … 4 5 6 … 16"), a
 * "10 / page" choice and, on long lists, "Go to page". Phones get previous/next with "Page 2 of 16".
 * Hidden when the list is shorter than the smallest page size.
 */
export function PaginationBar({ page, pageSize, total, onPageSize, hrefFor, onPage, labels = englishPaginationLabels, tone = "admin", sizes = pageSizes, className }: PaginationBarProps) {
  if (total <= sizes[0]) return null;
  const pages = pageCount(total, pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const go = { hrefFor, onPage };
  return (
    <nav aria-label={labels.pages} className={cn("mt-6 flex flex-col items-center gap-2 text-ink-600", tone === "admin" ? "text-body" : "text-sm", className)}>
      <div className="flex max-w-full flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-4xl border border-ink-100 bg-white px-4 py-3 shadow-card sm:px-6">
        {pages > 1 && <PageNumbers page={page} pages={pages} go={go} labels={labels} />}
        <Select aria-label={labels.perPage} value={String(pageSize)} className="w-32" triggerClassName="rounded-full! px-4!" options={sizes.map((s) => ({ value: String(s), label: fill(labels.sizeOption, { size: s }) }))} onChange={(v) => onPageSize(Number(v))} />
        {pages > 5 && <GoToPage key={page} pages={pages} go={go} labels={labels} />}
      </div>
      <p aria-live="polite" className="tabular-nums">{fill(labels.showing, { from, to, total })}</p>
    </nav>
  );
}

type Go = Pick<PaginationBarProps, "hrefFor" | "onPage">;

function PageNumbers({ page, pages, go, labels }: { page: number; pages: number; go: Go; labels: PaginationLabels }) {
  return (
    <div className="flex items-center gap-1">
      <PageButton target={page - 1} disabled={page === 1} go={go} label={labels.previous}><ChevronLeft className="size-4" aria-hidden /></PageButton>
      <span className="px-2 whitespace-nowrap tabular-nums sm:hidden">{fill(labels.pageOf, { page, pages })}</span>
      <ol className="hidden items-center gap-1 sm:flex">
        {pageSlots(page, pages).map((slot, i) => (
          <li key={slot === "gap" ? `gap-${i}` : slot}>
            {slot === "gap" ? <span className="px-1 text-ink-400">•••</span> : <PageButton target={slot} isCurrent={slot === page} go={go} label={fill(labels.pageOf, { page: slot, pages })}>{slot}</PageButton>}
          </li>
        ))}
      </ol>
      <PageButton target={page + 1} disabled={page === pages} go={go} label={labels.next}><ChevronRight className="size-4" aria-hidden /></PageButton>
    </div>
  );
}

/** Type a page number and press Enter. Numbers past the ends go to the first or last page. */
function GoToPage({ pages, go, labels }: { pages: number; go: Go; labels: PaginationLabels }) {
  const router = useRouter();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const asked = Math.trunc(Number(new FormData(event.currentTarget).get("page")));
    if (!asked) return;
    const target = Math.min(Math.max(asked, 1), pages);
    if (go.hrefFor) router.push(go.hrefFor(target));
    else go.onPage?.(target);
  };
  return (
    <form onSubmit={submit}>
      <label className="flex items-center gap-2 whitespace-nowrap">
        {labels.goTo}
        <input name="page" inputMode="numeric" pattern="[0-9]*" autoComplete="off" className="h-10 w-16 rounded-full border border-ink-200 bg-white text-center text-ink-900 tabular-nums focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none" />
        {labels.page}
      </label>
    </form>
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

const buttonClass = "grid h-9 min-w-9 place-items-center rounded-full border px-2 font-semibold tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none";

function PageButton({ target, go, label, isCurrent, disabled, children }: PageButtonProps) {
  const className = cn(buttonClass, isCurrent ? "border-brand-700 bg-brand-100 text-brand-800" : "border-transparent text-ink-800 hover:bg-ink-50 hover:text-brand-700");
  if (disabled) return <span aria-disabled className={cn(buttonClass, "border-transparent text-ink-300")}><span className="sr-only">{label}</span>{children}</span>;
  if (go.hrefFor) return <Link href={go.hrefFor(target)} aria-label={label} aria-current={isCurrent ? "page" : undefined} className={className}>{children}</Link>;
  return <button type="button" onClick={() => go.onPage?.(target)} aria-label={label} aria-current={isCurrent ? "page" : undefined} className={className}>{children}</button>;
}
