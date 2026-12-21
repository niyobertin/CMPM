import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const tones = { brand: "bg-brand-50 text-brand-700", accent: "bg-accent-50 text-accent-700", sky: "bg-sky-50 text-ink-700", success: "bg-success/10 text-success" };

type CompactStatProps = { icon: LucideIcon; label: string; value: number | string; hint?: string; tone?: keyof typeof tones; /** Smaller card for profile pages. */ dense?: boolean };

/** Summary card for dense admin pages: round icon, label, number and an optional note ("63%"). */
export function CompactStat({ icon: Icon, label, value, hint, tone = "brand", dense }: CompactStatProps) {
  return (
    <div className={cn("flex items-center gap-3 rounded-xl border border-ink-100 bg-white shadow-xs", dense ? "px-3 py-2.5" : "px-4 py-3.5")}>
      <span className={cn("grid shrink-0 place-items-center rounded-full", dense ? "size-9" : "size-12", tones[tone])}>
        <Icon className={dense ? "size-4" : "size-6"} strokeWidth={1.75} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-bold text-ink-900", dense ? "text-caption" : "text-body")}>{label}</p>
        <p className={cn("leading-tight font-extrabold text-ink-900 tabular-nums", dense ? "text-title" : "text-metric")}>{value}</p>
      </div>
      {hint && <span className={cn("rounded-md px-2 py-1 text-caption font-bold tabular-nums", tones[tone])}>{hint}</span>}
    </div>
  );
}

export function CompactStatGrid({ children }: { children: React.ReactNode }) {
  return <div className="mb-3 grid grid-cols-2 gap-3 xl:grid-cols-4">{children}</div>;
}
