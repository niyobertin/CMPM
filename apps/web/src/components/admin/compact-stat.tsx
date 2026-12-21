import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const tones = { brand: "bg-brand-50 text-brand-700", accent: "bg-accent-50 text-accent-700", sky: "bg-sky-50 text-ink-700", success: "bg-success/10 text-success" };

type CompactStatProps = { icon: LucideIcon; label: string; value: number | string; hint?: string; tone?: keyof typeof tones };

/** Small summary card for dense admin pages: icon, label, number and an optional note ("63%"). */
export function CompactStat({ icon: Icon, label, value, hint, tone = "brand" }: CompactStatProps) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-ink-100 bg-white px-4 py-3.5 shadow-xs">
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", tones[tone])}><Icon className="size-6" strokeWidth={1.75} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-body font-bold text-ink-900">{label}</p>
        <p className="text-metric leading-tight font-extrabold text-ink-900 tabular-nums">{value}</p>
      </div>
      {hint && <span className={cn("rounded-md px-2 py-1 text-caption font-bold tabular-nums", tones[tone])}>{hint}</span>}
    </div>
  );
}

export function CompactStatGrid({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</div>;
}
