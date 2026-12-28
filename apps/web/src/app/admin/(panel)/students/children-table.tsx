"use client";

import { GraduationCap, Maximize2, Minimize2, Search, SlidersHorizontal, School, Users, CalendarRange, Globe, ArrowDownUp, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ColumnPicker } from "@/components/admin/column-picker";
import { EmptyRow } from "@/components/admin/empty-list";
import { TabBar } from "@/components/admin/tab-bar";
import { PaginationBar } from "@/components/ui/pagination-bar";
import { Select } from "@/components/ui/select";
import type { StudentRow } from "@/lib/api-types";
import { useChildrenPage } from "./use-children-page";
import { usePersistedState } from "@/lib/use-persisted-state";
import { childColumns, genderText, toggleableColumns } from "./child-columns";
import { ChildRow } from "./child-row";
import { defaultView, periods, sorts, type View } from "./children-view";

const control = "h-8 text-[13px]";
const options = (values: string[], all: string) => [{ value: "all", label: all }, ...values.map((v) => ({ value: v, label: v }))];
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

type Props = { students: StudentRow[]; canWrite: boolean; counts: { all: number; funded: number; needs_sponsor: number; partial: number } };

/** The children directory: status tabs, filters, every recorded field, pinned photo/name/actions, column choices and an expanded view. */
export function ChildrenTable({ students, canWrite, counts }: Props) {
  const [view, setView] = usePersistedState<View>("cmp:children:view", defaultView, "session");
  const [hidden, setHidden] = usePersistedState<{ hidden: string[] }>("cmp:children:columns", { hidden: [] });
  const [expanded, setExpanded] = useState(false);
  const set = (patch: Partial<View>) => setView({ ...view, ...patch });

  const { list, pager, loading } = useChildrenPage(view, students);
  const visible = list?.items ?? [];
  const top = useRef<HTMLDivElement>(null);
  const offset = (pager.page - 1) * pager.pageSize;
  const schools = useMemo(() => unique(students.map((s) => s.school)), [students]);
  const grades = useMemo(() => unique(students.map((s) => s.className)), [students]);

  useEffect(() => {
    if (!expanded) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [expanded]);

  const tabs = [
    { id: "all", label: "All Children", count: counts.all },
    { id: "funded", label: "Sponsored", count: counts.funded },
    { id: "needs_sponsor", label: "Available", count: counts.needs_sponsor },
    { id: "partial", label: "Pending", count: counts.partial },
  ];
  const shownColumns = childColumns.filter((c) => !hidden.hidden.includes(c.id));

  return (
    <div ref={top} className={expanded ? "fixed inset-0 z-40 flex flex-col overflow-hidden bg-ink-50 p-3" : "scroll-mt-24"}>
      <TabBar tabs={tabs} active={view.status} label="Children by sponsorship status" onSelect={(status) => set({ status: status as View["status"] })} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative block w-full sm:w-56">
          <span className="sr-only">Search children</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input type="search" value={view.query} onChange={(e) => set({ query: e.target.value })} placeholder="Search name, school, parent…" className="block h-10 w-full rounded-lg border border-ink-200 bg-white pr-3 pl-8 text-body placeholder:text-ink-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none" />
        </label>
        <Filter icon={School} label="School" value={view.school} onChange={(school) => set({ school })} options={options(schools, "All schools")} />
        <Filter icon={GraduationCap} label="Grade" value={view.grade} onChange={(grade) => set({ grade })} options={options(grades, "All grades")} />
        <Filter icon={Users} label="Gender" value={view.gender} onChange={(gender) => set({ gender })} options={[{ value: "all", label: "All genders" }, ...Object.entries(genderText).map(([value, label]) => ({ value, label }))]} />
        <Filter icon={CalendarRange} label="Period" value={view.period} onChange={(period) => set({ period })} options={periods} />
        <MoreFilters>
          <Filter icon={Globe} label="Website" value={view.visibility} onChange={(visibility) => set({ visibility: visibility as View["visibility"] })} options={[{ value: "all", label: "Public & hidden" }, { value: "public", label: "Public" }, { value: "hidden", label: "Hidden" }]} />
          <Filter icon={ArrowDownUp} label="Sort" value={view.sort} onChange={(sort) => set({ sort })} options={sorts} />
        </MoreFilters>
        <div className="ml-auto flex gap-2">
          <ColumnPicker columns={toggleableColumns} hidden={hidden.hidden} onChange={(next) => setHidden({ hidden: next })} />
          <button type="button" onClick={() => setExpanded((v) => !v)} aria-pressed={expanded} aria-label={expanded ? "Exit full screen" : "Expand table"} title={expanded ? "Exit full screen" : "Expand table"} className="grid size-10 place-items-center rounded-lg border border-ink-200 bg-white text-ink-800 hover:bg-ink-50">
            {expanded ? <Minimize2 className="size-4" aria-hidden /> : <Maximize2 className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
      <div className={`min-h-0 overflow-auto rounded-lg border border-ink-200 bg-white ${expanded ? "flex-1" : "max-h-[calc(100vh-17rem)] min-h-64"}`}>
        <table className="w-max min-w-full border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-[3] bg-[#F8FAFC] text-[12px] font-bold text-ink-900">
            <tr className="h-11 border-b border-ink-200">
              <th className="sticky left-0 z-[4] w-10 min-w-10 bg-[#F8FAFC] px-2.5">#</th>
              {shownColumns.map((c) => <th key={c.id} scope="col" className={`bg-[#F8FAFC] px-2.5 ${c.width} ${c.id === "photo" ? "sticky left-10 z-[4]" : ""} ${c.id === "name" ? "sticky left-[112px] z-[4]" : ""}`}>{c.label}</th>)}
              {!hidden.hidden.includes("visibility") && <th scope="col" className="w-32 min-w-32 bg-[#F8FAFC] px-2.5">Visibility</th>}
              <th scope="col" className="sticky right-0 z-[4] w-32 min-w-32 bg-[#F8FAFC] px-2.5 text-right shadow-[-1px_0_0_#E5E7EB]">Actions</th>
            </tr>
          </thead>
          <tbody aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            {visible.map((s, i) => <ChildRow key={s.id} student={s} n={offset + i + 1} hidden={hidden.hidden} canWrite={canWrite} />)}
            {list?.total === 0 && <EmptyRow colSpan={shownColumns.length + 3} icon={GraduationCap} title="No children found" description="Import children from Excel or add one to start tracking sponsorship." filtered={students.length > 0} />}
          </tbody>
        </table>
      </div>
      <div className="mt-2"><PaginationBar {...pager} /></div>
    </div>
  );
}

/** A filter drawn as "Label: value" in one bordered box. */
function Filter({ icon: Icon, label, value, onChange, options: opts }: { icon: LucideIcon; label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }): ReactNode {
  return (
    <div className="flex h-10 items-center rounded-lg border border-ink-200 bg-white pl-2.5 text-[13px]">
      <Icon className="mr-1.5 size-4 shrink-0 text-ink-400" aria-hidden />
      <span className="text-ink-600">{label}:</span>
      <Select value={value} onChange={onChange} aria-label={label} options={opts} className="min-w-28" triggerClassName={`${control} !min-h-0 !border-0 !bg-transparent !px-2 font-semibold !shadow-none !ring-0`} listClassName="min-w-44" />
    </div>
  );
}

/** Less-used filters (website visibility, sort order) tucked into one button so the toolbar stays on one line. */
function MoreFilters({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 text-[13px] font-semibold text-ink-800 hover:bg-ink-50">
        <SlidersHorizontal className="size-4" aria-hidden /> More
      </button>
      {open && <div className="absolute left-0 z-30 mt-1 flex w-64 flex-col gap-2 rounded-lg border border-ink-200 bg-white p-2 shadow-lg">{children}</div>}
    </div>
  );
}
