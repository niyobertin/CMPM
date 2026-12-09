import { cn } from "@/lib/cn";

type BoneProps = { className?: string; dark?: boolean };

/** One grey placeholder shape with the light wave. Size and rounding come from `className`. */
export function Bone({ className, dark }: BoneProps) {
  return <div aria-hidden className={cn("skeleton rounded-lg", dark && "skeleton-dark", className)} />;
}

/** Lines of text; the last one is shorter, like the end of a paragraph. */
export function TextLines({ lines = 2, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden className={cn("space-y-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} className={cn("h-3", i === lines - 1 && lines > 1 ? "w-3/5" : "w-full")} />
      ))}
    </div>
  );
}

/**
 * Wrapper for every loading screen: tells screen readers that content is loading,
 * while the shapes inside stay hidden from them.
 */
export function SkeletonScreen({ label = "Loading…", className, children }: { label?: string | null; className?: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      {/* Public pages pass null: their fallbacks can't read the visitor's language, and English would be wrong. */}
      {label && <span className="sr-only">{label}</span>}
      {children}
    </div>
  );
}

/** A public-site card: photo, date, title and two lines of summary. */
export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card", className)}>
      <Bone className="aspect-[16/10] rounded-none" />
      <div className="space-y-3 p-6">
        <Bone className="h-3 w-24" />
        <Bone className="h-5 w-4/5" />
        <TextLines lines={2} />
        <Bone className="h-4 w-24" />
      </div>
    </div>
  );
}

const gridCols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" } as const;

export function CardGridSkeleton({ count = 6, cols = 3 }: { count?: number; cols?: keyof typeof gridCols }) {
  return (
    <div className={cn("grid gap-6", gridCols[cols])}>
      {Array.from({ length: count }, (_, i) => <CardSkeleton key={i} />)}
    </div>
  );
}
