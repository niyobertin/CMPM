"use client";

import type { FundingStatus } from "@cmp/shared/sponsorship";
import { Search, UserRoundSearch, MapPin, ArrowDownUp } from "lucide-react";
import { useState } from "react";
import type { StudentCard } from "@/content/students";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { inputStyles } from "@/components/forms/field";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationBar, type PaginationLabels } from "@/components/ui/pagination-bar";
import { usePagedItems } from "@/components/ui/use-paged-items";
import { Select } from "@/components/ui/select";
import { ChildrenRow } from "./sponsor-students";

type StatusFilter = "all" | FundingStatus;
type ChildrenBrowserProps = {
  students: StudentCard[];
  t: Dictionary["child"];
  intlLocale: string;
  labels: { pagination: PaginationLabels; noMatchTitle: string; clearFilters: string };
};

/** Pages of ten, so rows of five always come out full. */
const childPageSizes = [10, 20, 40, 80] as const;

/** Fully sponsored children are not listed, so there is no filter for them. */
const statusFilters: StatusFilter[] = ["all", "needs_sponsor", "partial"];

/** "need" keeps the order the server sends: children waiting longest for support first. */
type Sort = "az" | "za" | "need";

function sorted(students: StudentCard[], sort: Sort, intlLocale: string): StudentCard[] {
  if (sort === "need") return students;
  const byName = [...students].sort((a, b) => a.fullName.localeCompare(b.fullName, intlLocale, { sensitivity: "base" }));
  return sort === "az" ? byName : byName.reverse();
}

function matches(student: StudentCard, filters: { query: string; status: StatusFilter; area: string }): boolean {
  const query = filters.query.trim().toLowerCase();
  if (query && !student.fullName.toLowerCase().includes(query)) return false;
  if (filters.status !== "all" && student.funding.status !== filters.status) return false;
  return !filters.area || student.location === filters.area;
}

/** Child cards with name search, funding-status chips and an area filter (all in the browser: the list is small). */
export function ChildrenBrowser({ students, t, intlLocale, labels }: ChildrenBrowserProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [area, setArea] = useState("");
  const [sort, setSort] = useState<Sort>("az");
  const areas = [...new Set(students.map((s) => s.location).filter(Boolean))].sort();
  const shown = sorted(students.filter((student) => matches(student, { query, status, area })), sort, intlLocale);
  const { visible, pager, top } = usePagedItems(shown, { sizes: childPageSizes, resetKey: `${query}|${status}|${area}|${sort}` });
  const clear = () => {
    setQuery("");
    setStatus("all");
    setArea("");
  };
  return (
    <div ref={top} className="scroll-mt-28 space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="relative block">
          <span className="sr-only">{t.searchLabel}</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.searchLabel} className={cn(inputStyles, "pl-11")} />
        </label>
        {areas.length > 1 && (
          <Select tone="site" icon={MapPin} aria-label={t.areaLabel} value={area} onChange={setArea} options={[{ value: "", label: t.allAreas }, ...areas.map((a) => ({ value: a, label: a }))]} />
        )}
        <Select tone="site" icon={ArrowDownUp} aria-label={t.sortLabel} value={sort} onChange={(value) => setSort(value as Sort)} options={[{ value: "az", label: t.sortAz }, { value: "za", label: t.sortZa }, { value: "need", label: t.sortNeed }]} />
      </div>
      <StatusChips active={status} onChange={setStatus} t={t} />
      {shown.length > 0 ? (
        <>
          <ChildrenRow key={pager.page} students={visible} t={t} intlLocale={intlLocale} />
          <PaginationBar {...pager} labels={labels.pagination} tone="site" />
        </>
      ) : (
        <EmptyState icon={UserRoundSearch} title={labels.noMatchTitle} description={t.noMatch}
          action={<button type="button" onClick={clear} className={buttonStyles({ variant: "outline", className: "rounded-full" })}>{labels.clearFilters}</button>} />
      )}
    </div>
  );
}

type StatusChipsProps = { active: StatusFilter; onChange: (status: StatusFilter) => void; t: Dictionary["child"] };

function StatusChips({ active, onChange, t }: StatusChipsProps) {
  return (
    <div role="group" aria-label={t.statusLabel} className="flex flex-wrap gap-2">
      {statusFilters.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={status === active}
          onClick={() => onChange(status)}
          className={cn("rounded-full border px-4 py-2 text-sm font-semibold transition", status === active ? "border-accent-700 bg-accent-700 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-brand-500")}
        >
          {status === "all" ? t.allChildren : t.statuses[status]}
        </button>
      ))}
    </div>
  );
}
