import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";

const tones = {
  brand: "bg-brand-50 text-brand-700",
  accent: "bg-accent-50 text-accent-700",
  sky: "bg-sky-50 text-ink-700",
  danger: "bg-danger/10 text-danger",
  ink: "bg-ink-100 text-ink-700",
};

type StatCardProps = { icon: LucideIcon; label: string; value: number | string; hint?: string; href?: string; tone?: keyof typeof tones };

/** Icon tile, label and a large number. Clickable when it has somewhere to go. */
export function StatCard({ icon: Icon, label, value, hint, href, tone = "brand" }: StatCardProps) {
  const long = typeof value === "string" && value.length > 12;
  const body = (
    <>
      <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl sm:size-14", tones[tone])}>
        <Icon className="size-6 sm:size-7" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-body leading-tight font-semibold text-ink-800">{label}</span>
        <span className={cn("mt-1 block font-extrabold break-words text-ink-900 tabular-nums", long ? "text-title" : "text-metric")}>{value}</span>
        {hint && <span className="mt-0.5 block text-caption text-ink-500">{hint}</span>}
      </span>
    </>
  );
  const className = "flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-5 shadow-card transition";
  return href ? (
    <Link href={href} className={`${className} hover:-translate-y-0.5 hover:shadow-card-hover`}>{body}</Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** Up to four summary cards in a row (two on tablets, one on phones). */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}
