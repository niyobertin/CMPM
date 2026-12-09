"use client";

import { GraduationCap, Search } from "lucide-react";
import { useState } from "react";
import { fundingStatuses, type FundingStatus } from "@cmp/shared/sponsorship";
import { EmptyRow } from "@/components/admin/empty-list";
import { Panel } from "@/components/admin/panel";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { usePagedItems } from "@/components/ui/use-paged-items";
import type { StudentRow } from "@/lib/api-types";
import { ChildRow, statusText } from "./child-row";

type Filter = FundingStatus | "all";

function matches(s: StudentRow, query: string, filter: Filter) {
  const q = query.trim().toLowerCase();
  const inText = !q || [s.fullName, s.school, s.code].some((v) => v.toLowerCase().includes(q));
  return inText && (filter === "all" || s.funding.status === filter);
}

/** Searchable, filterable table of every child. */
export function ChildrenTable({ students }: { students: StudentRow[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const shown = students.filter((s) => matches(s, query, filter));
  const { visible, pager, top } = usePagedItems(shown, { resetKey: `${query}|${filter}|${students.length}` });
  const offset = (pager.page - 1) * pager.pageSize;

  return (
    <Panel>
      <div ref={top} className="mb-4 scroll-mt-28 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-title font-bold text-ink-900">Child profiles</h2>
        <Filters query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} />
      </div>
      <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6 xl:overflow-visible">
        <table className="w-full min-w-[800px] whitespace-nowrap text-left text-body">
          <thead>
            <tr className="bg-ink-50 font-bold text-ink-900">
              <th className="w-10 rounded-l-xl px-4 py-3"><span aria-hidden>#</span><span className="sr-only">Number</span></th>
              {["Child", "School", "Class", "Status", "Funding progress"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}
              <th className="rounded-r-xl px-4 py-3"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {visible.map((s, i) => <ChildRow key={s.id} student={s} n={offset + i + 1} />)}
            {shown.length === 0 && <EmptyRow colSpan={7} icon={GraduationCap} title="No children yet" description="Import children from Excel or add one to start tracking sponsorship." filtered={students.length > 0} />}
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
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
      <label className="relative block sm:w-80">
        <span className="sr-only">Search by name or school</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
        <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="Search by name or school"
          className="h-11 w-full rounded-lg border border-ink-200 bg-white pr-3 pl-9 text-body focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none" />
      </label>
      <select value={filter} onChange={(e) => onFilter(e.target.value as Filter)} aria-label="Filter by status"
        className="h-11 rounded-lg border border-ink-200 bg-white px-3 text-body sm:w-48 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none">
        <option value="all">All statuses</option>
        {fundingStatuses.map((s) => <option key={s} value={s}>{statusText[s]}</option>)}
      </select>
    </div>
  );
}
