import { cn } from "@/lib/cn";

const tones = {
  published: "bg-success/10 text-success",
  draft: "bg-ink-100 text-ink-600",
  new: "bg-accent-500/10 text-accent-700",
  read: "bg-ink-100 text-ink-600",
  archived: "bg-ink-100 text-ink-500",
  active: "bg-success/10 text-success",
  inactive: "bg-danger/10 text-danger",
  pending: "bg-accent-500/10 text-accent-700",
  succeeded: "bg-success/10 text-success",
  failed: "bg-danger/10 text-danger",
  cancelled: "bg-ink-100 text-ink-500",
  reversed: "bg-danger/10 text-danger",
  offered: "bg-accent-500/10 text-accent-700",
  approved: "bg-sky-100 text-ink-800",
  received: "bg-success/10 text-success",
  declined: "bg-ink-100 text-ink-500",
  closed: "bg-ink-100 text-ink-600",
  delivered: "bg-success/10 text-success",
} as const;

export type BadgeTone = keyof typeof tones;

export function StatusBadge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-caption font-semibold", tones[tone])}>
      {children}
    </span>
  );
}
