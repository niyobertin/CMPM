import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export type TimelineEvent = { id: string; icon: LucideIcon; summary: string; at: string; by?: string | null; tone?: "brand" | "success" | "accent" };

const tones = { brand: "bg-brand-50 text-brand-700", success: "bg-success/10 text-success", accent: "bg-accent-50 text-accent-700" };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Compact vertical timeline of dated events. */
export function ActivityTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <ol className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-ink-200">
      {events.map(({ id, icon: Icon, summary, at, by, tone = "brand" }) => (
        <li key={id} className="relative flex gap-3">
          <span className={cn("relative z-[1] grid size-7 shrink-0 place-items-center rounded-full ring-2 ring-white", tones[tone])}><Icon className="size-3.5" aria-hidden /></span>
          <div className="min-w-0 pt-0.5 text-body">
            <p className="text-ink-900">{summary}</p>
            <p className="text-caption text-ink-500">{when(at)}{by ? ` · ${by}` : ""}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
