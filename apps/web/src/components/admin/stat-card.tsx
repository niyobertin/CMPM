import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

/** Icon colours only: the icon sits straight on the card, with no tile behind it. */
const tones = {
  brand: "text-brand-600",
  accent: "text-accent-600",
  sky: "text-brand-400",
  success: "text-success",
  danger: "text-danger",
  ink: "text-ink-500",
};

export type StatTone = keyof typeof tones;

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: number | string;
  /** A short note under the number: a comparison, a share or a breakdown. */
  hint?: string;
  href?: string;
  tone?: StatTone;
  /** Red border for a figure that needs attention. */
  alert?: boolean;
};

/**
 * The one statistic card of the app: icon, divider, title, number and note.
 * Its size is fixed here on purpose; screens choose what it says, never how big it is.
 */
export function StatCard({ icon: Icon, label, value, hint, href, tone = "brand", alert }: StatCardProps) {
  // Long amounts step down a size so they stay inside the card.
  const long = String(value).length > 12;
  const body = (
    <>
      <Icon className={cn("size-kpi-icon shrink-0", tones[tone])} strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1 self-stretch border-l border-ink-100 pl-2.5 md:pl-3">
        <span className="flex h-full flex-col justify-center">
          <span className="line-clamp-2 text-kpi-title font-semibold text-ink-600" title={label}>{label}</span>
          <span className={cn("font-extrabold wrap-anywhere text-ink-900 tabular-nums", long ? "text-kpi-title" : "text-kpi-value")}>
            <StatValue value={value} />
          </span>
          {hint && <span className="line-clamp-2 text-kpi-hint wrap-anywhere text-ink-500" title={hint}>{hint}</span>}
        </span>
      </span>
    </>
  );
  const className = cn(
    "flex h-full min-h-19 w-full max-w-55 items-center gap-2.5 rounded-lg border bg-white p-2.5 shadow-xs transition md:min-h-20 md:gap-3 md:p-3 lg:min-h-21",
    alert ? "border-danger" : "border-ink-100",
  );
  return href ? (
    <Link href={href} className={cn(className, "hover:-translate-y-0.5 hover:shadow-card")}>{body}</Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Each "·"-separated part stays on one line. */
function StatValue({ value }: { value: number | string }) {
  const parts = String(value).split(" · ");
  return parts.map((part, index) => (
    <span key={part} className="inline-block max-w-full">
      {part}
      {index < parts.length - 1 && <span className="px-1 text-ink-400">·</span>}
    </span>
  ));
}

/**
 * Lays cards out by the room they have, not by the screen: one per row on a narrow phone,
 * two from 23.25rem, four from 47.25rem, so a card is never narrower than 11.25rem.
 */
export function StatGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("@container mb-4", className)}>
      <div className="grid grid-cols-[minmax(0,13.75rem)] gap-3 @min-[23.25rem]:grid-cols-[repeat(2,minmax(0,13.75rem))] @min-[47.25rem]:grid-cols-[repeat(4,minmax(0,13.75rem))]">
        {children}
      </div>
    </div>
  );
}
