import { cn } from "@/lib/cn";
import { rail } from "@/components/ui/rail";
import { Bone, SkeletonScreen, TextLines } from "@/components/ui/skeleton";
import { ChartSkeleton, HeaderSkeleton, PanelSkeleton, StatsSkeleton } from "@/components/admin/skeletons";

/** The sponsor app while it loads: dark icon rail, app bar, greeting, summary cards, chart and activity. */
export function PortalSkeleton() {
  return (
    <SkeletonScreen label={null} className="min-h-screen bg-ink-50">
      <div data-rail="expanded" data-drawer="closed" className={rail.frame}>
        <aside aria-hidden className={cn(rail.aside, "gap-3 bg-ink-900 p-3")}>
          <Bone dark className="mx-auto my-4 h-9 w-full max-w-40" />
          {Array.from({ length: 8 }, (_, i) => <Bone dark key={i} className="h-9 w-full rounded-xl" />)}
        </aside>
        <div className="flex h-20 items-center gap-3 border-b border-ink-100 bg-white px-4 sm:px-6 lg:px-8">
          <Bone className="size-10" />
          <span className="flex-1" />
          <Bone className="h-9 w-28 rounded-lg" />
          <Bone className="size-10 rounded-full" />
        </div>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <HeaderSkeleton action={false} />
          <StatsSkeleton />
          <div className="grid items-start gap-6 xl:grid-cols-3">
            <PanelSkeleton className="xl:col-span-2"><ChartSkeleton /></PanelSkeleton>
            <PanelSkeleton><TextLines lines={6} /></PanelSkeleton>
          </div>
        </div>
      </div>
    </SkeletonScreen>
  );
}
