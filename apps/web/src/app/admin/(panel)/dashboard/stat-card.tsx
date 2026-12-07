import type { LucideIcon } from "lucide-react";
import Link from "next/link";

type StatCardProps = { icon: LucideIcon; label: string; value: number; href?: string };

/** Icon tile, label and a large number. Clickable when it has somewhere to go. */
export function StatCard({ icon: Icon, label, value, href }: StatCardProps) {
  const body = (
    <>
      <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon className="size-8" strokeWidth={1.75} aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-base leading-tight font-semibold text-ink-800">{label}</span>
        <span className="mt-1 block text-4xl font-extrabold text-ink-900 tabular-nums">{value}</span>
      </span>
    </>
  );
  const className = "flex items-center gap-5 rounded-2xl border border-ink-100 bg-white p-5 shadow-card transition";
  return href ? (
    <Link href={href} className={`${className} hover:-translate-y-0.5 hover:shadow-card-hover`}>{body}</Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
