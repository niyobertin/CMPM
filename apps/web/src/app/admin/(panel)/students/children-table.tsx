"use client";

import { GraduationCap, Search } from "lucide-react";
import { useState } from "react";
import { fundingStatuses, type FundingStatus } from "@cmp/shared/sponsorship";
import { inputClass } from "@/components/admin/controls";
import { EmptyRow } from "@/components/admin/empty-list";
import { Panel } from "@/components/admin/panel";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { Select } from "@/components/ui/select";
import { usePagedItems } from "@/components/ui/use-paged-items";
import type { StudentRow } from "@/lib/api-types";
import { ChildRow, childColumns, statusText } from "./child-row";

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
  const shown = students.filter((s) => matches(s, query, filter));
  const { visible, pager, top } = usePagedItems(shown, { resetKey: `${query}|${filter}|${students.length}` });
  const offset = (pager.page - 1) * pager.pageSize;

  return (
    <Panel>
      {/* One line of controls: title, search, status, period and order. */}
      <div ref={top} className="mb-4 flex flex-wrap items-center gap-2 scroll-mt-28">
        <h2 className="mr-2 text-title font-bold text-ink-900">Child profiles</h2>
        <Filters query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} />
        {controls}
      </div>
      <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
        <table className="w-full min-w-[2200px] whitespace-nowrap text-left text-body">
          <thead>
            <tr className="bg-ink-50 font-bold text-ink-900">
              <th className="w-10 rounded-l-xl px-4 py-3"><span aria-hidden>#</span><span className="sr-only">Number</span></th>
              {childColumns.map((h) => <th key={h} className={h === "Child" ? "sticky left-0 z-[1] bg-ink-50 px-4 py-3" : "px-4 py-3"}>{h}</th>)}
              <th className="rounded-r-xl px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {visible.map((s, i) => <ChildRow key={s.id} student={s} n={offset + i + 1} />)}
            {shown.length === 0 && <EmptyRow colSpan={childColumns.length + 2} icon={GraduationCap} title="No children yet" description="Import children from Excel or add one to start tracking sponsorship." filtered={students.length > 0} />}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-body text-ink-500">{shown.length} {shown.length === 1 ? "child" : "children"}{shown.length !== students.length && ` of ${students.length}`}</p>
      <PaginationBar {...pager} />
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
