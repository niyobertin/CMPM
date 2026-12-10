import { cn } from "@/lib/cn";
import { rail } from "@/components/ui/rail";
import { Bone, TextLines } from "@/components/ui/skeleton";

/** Placeholders shaped like the dashboard's real parts, so a loading page already looks like what's coming. */

export function SidebarSkeleton() {
  return (
    <aside aria-hidden className={cn(rail.aside, "gap-3 bg-ink-900 p-3")}>
      <Bone dark className="mx-auto my-4 h-9 w-full max-w-40" />
      {Array.from({ length: 10 }, (_, i) => <Bone dark key={i} className="h-9 w-full rounded-xl" />)}
    </aside>
  );
}

export function TopBarSkeleton() {
  return (
    <div aria-hidden className="sticky top-0 z-20 flex h-20 items-center gap-4 border-b border-ink-100 bg-white px-4 sm:px-6 lg:px-8">
      <Bone className="size-10" />
      <Bone className="hidden h-11 max-w-md flex-1 rounded-xl md:block" />
      <span className="flex-1" />
      <Bone className="size-10 rounded-full" />
      <Bone className="h-10 w-10 rounded-full sm:w-40" />
    </div>
  );
}

/** Title, one line of description and (optionally) the button on the right. */
export function HeaderSkeleton({ action = true }: { action?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="w-full max-w-xl space-y-3">
        <Bone className="h-8 w-56" />
        <Bone className="h-4 w-full" />
      </div>
      {action && <Bone className="h-9 w-36" />}
    </div>
  );
}

/** The row of four summary cards: icon tile, label, big number. */
export function StatsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
          <Bone className="size-12 shrink-0 rounded-2xl sm:size-14" />
          <div className="flex-1 space-y-2">
            <Bone className="h-3.5 w-24" />
            <Bone className="h-7 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** The filter bar: dropdowns on the left, the item count on the right. */
export function ControlsSkeleton({ selects = 2 }: { selects?: number }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 shadow-xs">
      {Array.from({ length: selects }, (_, i) => <Bone key={i} className="h-10 w-44" />)}
      <Bone className="ml-auto h-3.5 w-20" />
    </div>
  );
}

/** A table: header row, then rows whose first column is the number and the second a name with a sub-line. */
export function TableSkeleton({ columns = 6, rows = 8 }: { columns?: number; rows?: number }) {
  const cells = Array.from({ length: columns - 2 }, (_, i) => i);
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
      <div className="flex gap-6 bg-ink-50 px-4 py-3.5">
        <Bone className="h-3 w-4" />
        <Bone className="h-3 w-32" />
        {cells.map((i) => <Bone key={i} className="hidden h-3 flex-1 sm:block" />)}
      </div>
      <div className="divide-y divide-ink-100">
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="flex items-center gap-6 px-4 py-3.5">
            <Bone className="h-3 w-4" />
            <div className="w-32 shrink-0 space-y-1.5 sm:w-40">
              <Bone className="h-3.5 w-full" />
              <Bone className="h-3 w-2/3" />
            </div>
            {cells.map((i) => <Bone key={i} className={cn("hidden h-3.5 flex-1 sm:block", i % 2 && "max-w-24")} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A list of rows: number, optional thumbnail, title with badges below, buttons on the right. */
export function RowListSkeleton({ rows = 6, thumbnail = false, actions = true }: { rows?: number; thumbnail?: boolean; actions?: boolean }) {
  return (
    <div className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 p-3 sm:p-4">
          <Bone className="h-3 w-4" />
          {thumbnail && <Bone className="size-14 shrink-0" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Bone className="h-4 w-3/5" />
            <div className="flex gap-2"><Bone className="h-4 w-16 rounded-full" /><Bone className="h-4 w-24" /></div>
          </div>
          {actions && <div className="hidden gap-2 sm:flex"><Bone className="size-8" /><Bone className="size-8" /><Bone className="h-8 w-16" /></div>}
        </div>
      ))}
    </div>
  );
}

/** A white panel with a title and some content shape inside. */
export function PanelSkeleton({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-xl border border-ink-100 bg-white p-5 shadow-xs sm:p-6", className)}>
      <Bone className="mb-5 h-5 w-40" />
      {children ?? <TextLines lines={4} />}
    </div>
  );
}

/** Label and input pairs, as on every edit form. */
export function FieldsSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="space-y-5">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="space-y-2">
          <Bone className="h-3.5 w-28" />
          <Bone className={cn("w-full", i === fields - 1 ? "h-28" : "h-11")} />
        </div>
      ))}
    </div>
  );
}

/** A small bar chart, for report and dashboard panels. */
export function ChartSkeleton() {
  const heights = ["h-1/3", "h-1/2", "h-2/5", "h-3/4", "h-3/5", "h-full", "h-2/3", "h-1/2"];
  return (
    <div className="flex h-48 items-end gap-3">
      {heights.map((h, i) => <Bone key={i} className={cn("flex-1 rounded-t-md rounded-b-none", h)} />)}
    </div>
  );
}
