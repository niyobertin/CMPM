"use client";

import { Columns3, GraduationCap, Search } from "lucide-react";
import { useState } from "react";
import { fundingStatuses, type FundingStatus } from "@cmp/shared/sponsorship";
import { inputClass } from "@/components/admin/controls";
import { EmptyRow } from "@/components/admin/empty-list";
import { Panel } from "@/components/admin/panel";
import { buttonStyles } from "@/components/ui/button";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { Select } from "@/components/ui/select";
import { usePagedItems } from "@/components/ui/use-paged-items";
import { cn } from "@/lib/cn";
import type { StudentRow } from "@/lib/api-types";
import { ChildRow, childColumnOptions, defaultVisibleColumns, statusText, type ChildColumnKey } from "./child-row";

type Filter = FundingStatus | "all";

function matches(s: StudentRow, query: string, filter: Filter) {
  const q = query.trim().toLowerCase();
  const inText = !q || [s.fullName, s.school, s.code, s.className, s.location, s.fatherName, s.motherName, s.dream, s.favoriteSubject].some((v) => (v ?? "").toLowerCase().includes(q));
  return inText && (filter === "all" || s.funding.status === filter);
}

/** Searchable, filterable table of every child. */
export function ChildrenTable({ students, controls }: { students: StudentRow[]; controls: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [visible, setVisible] = useState<Set<ChildColumnKey>>(() => new Set(defaultVisibleColumns));
  const shown = students.filter((s) => matches(s, query, filter));
  const { visible: rows, pager, top } = usePagedItems(shown, { resetKey: `${query}|${filter}|${students.length}` });
  const offset = (pager.page - 1) * pager.pageSize;
  const isVisible = (key: ChildColumnKey) => visible.has(key);
  const visibleCount = childColumnOptions.filter((column) => visible.has(column.key)).length;
  const colSpan = 5 + visibleCount;

  const toggle = (key: ChildColumnKey) =>
    setVisible((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Panel className="overflow-hidden p-0">
      <div ref={top} className="scroll-mt-28">
        <div className="flex flex-wrap items-center gap-2 border-b border-ink-100 px-4 py-3 sm:px-6">
          <h2 className="mr-2 text-title font-bold text-ink-900">Child profiles</h2>
          <Filters query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} />
          <details className="relative ml-auto">
            <summary className={cn(buttonStyles({ variant: "outline", size: "sm", className: "h-10 cursor-pointer list-none px-3 text-caption" }))}>
              <Columns3 className="size-4" aria-hidden /> Columns
            </summary>
            <div className="absolute right-0 z-20 mt-1 grid w-56 grid-cols-1 gap-0.5 rounded-xl border border-ink-100 bg-white p-2 shadow-card-hover">
              {childColumnOptions.map((column) => (
                <label key={column.key} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-body hover:bg-ink-50">
                  <input type="checkbox" checked={visible.has(column.key)} onChange={() => toggle(column.key)} className="size-4 accent-brand-600" />
                  {column.label}
                </label>
              ))}
            </div>
          </details>
        </div>
        <div className="px-4 pt-3 sm:px-6">{controls}</div>
      </div>
      <div className="overflow-x-auto px-4 sm:px-6">
        <div className="overflow-hidden rounded-xl border border-ink-100">
          <table className="w-full text-left text-[13px] whitespace-nowrap">
            <thead className="bg-ink-50 text-[11px] font-bold tracking-wide text-ink-600 uppercase">
              <tr>
                <th className="w-10 px-3 py-2.5" scope="col"><span aria-hidden>#</span><span className="sr-only">Number</span></th>
                <th className="sticky left-0 z-[2] border-r border-ink-100 bg-ink-50 px-3 py-2.5" scope="col">Child</th>
                {childColumnOptions.filter((column) => isVisible(column.key)).map((column) => (
                  <th key={column.key} className="px-3 py-2.5" scope="col">{column.label}</th>
                ))}
                <th className="px-3 py-2.5" scope="col">Status</th>
                <th className="px-3 py-2.5" scope="col">Funding progress</th>
                <th className="sticky right-0 z-[2] border-l border-ink-100 bg-ink-50 px-3 py-2.5 text-right" scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {rows.map((s, i) => <ChildRow key={s.id} student={s} n={offset + i + 1} visible={isVisible} />)}
              {shown.length === 0 && <EmptyRow colSpan={colSpan} icon={GraduationCap} title="No children yet" description="Import children from Excel or add one to start tracking sponsorship." filtered={students.length > 0} />}
            </tbody>
          </table>
        </div>
      </div>
      <div className="px-4 py-4 sm:px-6">
        <p className="text-caption text-ink-500">{shown.length} {shown.length === 1 ? "child" : "children"}{shown.length !== students.length && ` of ${students.length}`}</p>
        <PaginationBar {...pager} className="mt-3" />
      </div>
    </Panel>
  );
}

type FiltersProps = { query: string; onQuery: (q: string) => void; filter: Filter; onFilter: (f: Filter) => void };

function Filters({ query, onQuery, filter, onFilter }: FiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative block w-full sm:w-64">
        <span className="sr-only">Search children</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
        <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search name, school, parent, place…"
          className={`${inputClass} h-10 pl-9`} />
      </label>
      <Select value={filter} onChange={(value) => onFilter(value as Filter)} aria-label="Filter by status" className="w-40"
        options={[{ value: "all", label: "All statuses" }, ...fundingStatuses.map((s) => ({ value: s, label: statusText[s] }))]} />
    </div>
  );
}
