import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A titled card of label / value rows. Empty values show a dash, never a made-up value. */
export function DetailCard({ title, icon: Icon, actions, children, className }: { title: string; icon?: LucideIcon; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg border border-ink-200 bg-white p-4", className)}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-body font-bold text-ink-900">{Icon && <Icon className="size-4 text-ink-500" aria-hidden />}{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export type InfoValue = ReactNode | null | undefined;

export function InfoRow({ label, children, icon: Icon }: { label: string; children: InfoValue; icon?: LucideIcon }) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div className={cn("grid gap-2 py-1.5 text-body", Icon ? "grid-cols-[9.5rem_1fr]" : "grid-cols-[8.5rem_1fr]")}>
      <dt className="flex items-center gap-2 text-ink-600">{Icon && <Icon className="size-4 shrink-0 text-ink-500" aria-hidden />}{label}</dt>
      <dd className={cn("min-w-0 font-semibold break-words whitespace-pre-line", empty ? "text-ink-400" : "text-ink-900")}>{empty ? "—" : children}</dd>
    </div>
  );
}

export function InfoList({ rows }: { rows: ([string, InfoValue] | [string, InfoValue, LucideIcon])[] }) {
  return <dl>{rows.map(([label, value, icon]) => <InfoRow key={label} label={label} icon={icon}>{value}</InfoRow>)}</dl>;
}
