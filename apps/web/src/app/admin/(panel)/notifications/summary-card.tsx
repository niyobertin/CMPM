import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** Compact number card for the top of the notification list. */
export function SummaryCard({ icon: Icon, label, value, hint, tone }: { icon: LucideIcon; label: string; value: number; hint?: string; tone: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-ink-100 bg-white p-3 shadow-xs">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tone)}><Icon className="size-5" strokeWidth={1.75} aria-hidden /></span>
      <span className="min-w-0">
        <span className="block truncate text-caption font-semibold text-ink-700">{label}</span>
        <span className="block text-title leading-tight font-extrabold text-ink-900 tabular-nums">{value}</span>
        {hint && <span className="block truncate text-caption text-ink-500">{hint}</span>}
      </span>
    </div>
  );
}
