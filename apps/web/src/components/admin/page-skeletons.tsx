import { Bone, SkeletonScreen } from "@/components/ui/skeleton";
import { ChartSkeleton, ControlsSkeleton, FieldsSkeleton, HeaderSkeleton, PanelSkeleton, RowListSkeleton, StatsSkeleton, TableSkeleton } from "./skeletons";

/**
 * One loading screen per kind of dashboard page. Each copies the real page's layout
 * (header, stat cards, filters, then a table, list, grid or form) so nothing jumps when it arrives.
 */

/** Any page we have no closer match for: header, stats and a table. */
export function PageSkeleton() {
  return <TableScreen columns={6} />;
}

/** Donation dashboard: five metrics, chart and review, then recent transactions. */
export function DashboardSkeleton() {
  const summaryGrid = "mb-6 grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5";
  return (
    <SkeletonScreen>
      <HeaderSkeleton action />
      <Bone className="mb-5 h-24 w-full rounded-2xl" />
      <div className={summaryGrid}>
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex min-w-0 items-center gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
            <Bone className="size-12 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1 space-y-2"><Bone className="h-3.5 w-24" /><Bone className="h-7 w-24" /></div>
          </div>
        ))}
      </div>
      <div className="mb-5"><Bone className="h-14 w-full rounded-2xl" /></div>
      <div className="mb-6 grid min-w-0 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <PanelSkeleton><ChartSkeleton /></PanelSkeleton>
        <PanelSkeleton><RowListSkeleton rows={4} actions={false} /></PanelSkeleton>
      </div>
      <TableSkeleton columns={9} />
    </SkeletonScreen>
  );
}

/** A campaign's status: progress bar, four stats, then latest gifts beside the share link. */
export function CampaignStatusSkeleton() {
  return (
    <SkeletonScreen>
      <HeaderSkeleton />
      <PanelSkeleton className="mb-6">
        <Bone className="h-8 w-56" />
        <Bone className="mt-4 h-3 w-full rounded-full" />
      </PanelSkeleton>
      <StatsSkeleton />
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <PanelSkeleton><TableSkeleton columns={6} rows={5} /></PanelSkeleton>
        <PanelSkeleton><FieldsSkeleton fields={2} /></PanelSkeleton>
      </div>
    </SkeletonScreen>
  );
}

/** Lists shown as a table (donations, gifts, sponsors, audit log, subscribers). */
export function TableScreen({ columns = 7, filters = false, tabs = false }: { columns?: number; filters?: boolean; tabs?: boolean }) {
  return (
    <SkeletonScreen>
      <HeaderSkeleton />
      <StatsSkeleton />
      {filters && <Bone className="mb-5 h-20 w-full rounded-2xl" />}
      {tabs && <div className="mb-5 flex gap-4 border-b border-ink-100 pb-3"><Bone className="h-5 w-28" /><Bone className="h-5 w-36" /></div>}
      <ControlsSkeleton selects={3} />
      <TableSkeleton columns={columns} />
    </SkeletonScreen>
  );
}

/** Lists shown as rows (website content with thumbnails, letters, page texts, staff). */
export function RowsScreen({ thumbnail = false, stats = true }: { thumbnail?: boolean; stats?: boolean }) {
  return (
    <SkeletonScreen>
      <HeaderSkeleton />
      {stats && <StatsSkeleton />}
      <ControlsSkeleton />
      <RowListSkeleton thumbnail={thumbnail} />
    </SkeletonScreen>
  );
}

/** Contact messages: one card per message with its status, sender and time. */
export function MessagesSkeleton() {
  return (
    <SkeletonScreen>
      <HeaderSkeleton action={false} />
      <StatsSkeleton />
      <ControlsSkeleton selects={3} />
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl border border-ink-100 bg-white p-4 shadow-xs sm:p-5">
            <Bone className="h-5 w-14 rounded-full" />
            <Bone className="h-4 w-32" />
            <Bone className="hidden h-4 flex-1 sm:block" />
            <Bone className="ml-auto h-3 w-24" />
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

/** The media library: a grid of photo cards with a description below each. */
export function MediaSkeleton() {
  return (
    <SkeletonScreen>
      <HeaderSkeleton />
      <StatsSkeleton />
      <ControlsSkeleton />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
            <Bone className="aspect-[4/3] rounded-none" />
            <div className="space-y-2 p-3"><Bone className="h-4 w-4/5" /><Bone className="h-3 w-1/3" /></div>
          </div>
        ))}
      </div>
    </SkeletonScreen>
  );
}

/** One record (a donation, gift, letter, child or settlement): main panel and a side panel. */
export function DetailSkeleton() {
  return (
    <SkeletonScreen>
      <Bone className="mb-4 h-4 w-24" />
      <HeaderSkeleton />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <PanelSkeleton><DetailRows /></PanelSkeleton>
          <PanelSkeleton />
        </div>
        <PanelSkeleton><FieldsSkeleton fields={2} /></PanelSkeleton>
      </div>
    </SkeletonScreen>
  );
}

function DetailRows() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Array.from({ length: 6 }, (_, i) => <div key={i} className="space-y-2"><Bone className="h-3 w-20" /><Bone className="h-4 w-3/4" /></div>)}
    </div>
  );
}

/** Edit and create pages (content entry, child, settings, account, import). */
export function FormSkeleton({ fields = 6 }: { fields?: number }) {
  return (
    <SkeletonScreen>
      <HeaderSkeleton action={false} />
      <PanelSkeleton className="max-w-3xl"><FieldsSkeleton fields={fields} /><Bone className="mt-6 h-10 w-32" /></PanelSkeleton>
    </SkeletonScreen>
  );
}

/** Reports: totals, then charts and breakdown tables. */
export function ReportsSkeleton() {
  return (
    <SkeletonScreen>
      <HeaderSkeleton />
      <ControlsSkeleton />
      <StatsSkeleton />
      <div className="grid gap-6 lg:grid-cols-2">
        <PanelSkeleton><ChartSkeleton /></PanelSkeleton>
        <PanelSkeleton><ChartSkeleton /></PanelSkeleton>
        <PanelSkeleton><RowListSkeleton rows={4} actions={false} /></PanelSkeleton>
        <PanelSkeleton><RowListSkeleton rows={4} actions={false} /></PanelSkeleton>
      </div>
    </SkeletonScreen>
  );
}

/** Children: stats, the funding overview cards, then the searchable table. */
export function ChildrenSkeleton() {
  return (
    <SkeletonScreen>
      <HeaderSkeleton />
      <StatsSkeleton />
      <div className="mb-6 grid gap-5 lg:grid-cols-[3fr_2fr]">
        <PanelSkeleton><Bone className="h-4 w-full rounded-full" /></PanelSkeleton>
        <PanelSkeleton><Bone className="h-8 w-40" /></PanelSkeleton>
      </div>
      <ControlsSkeleton />
      <TableSkeleton columns={7} />
    </SkeletonScreen>
  );
}
