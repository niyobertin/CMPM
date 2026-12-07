import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const tones = {
  brand: "bg-brand-50 text-brand-700",
  accent: "bg-accent-50 text-accent-600",
  sky: "bg-sky-100 text-ink-800",
} as const;

type IconBadgeProps = { icon: LucideIcon; tone?: keyof typeof tones; className?: string };

/** An icon inside a tinted circle — used for focus areas and ways to give. */
export function IconBadge({ icon: Icon, tone = "brand", className }: IconBadgeProps) {
  return (
    <span className={cn("inline-flex size-12 shrink-0 items-center justify-center rounded-full", tones[tone], className)}>
      <Icon className="size-6" aria-hidden />
    </span>
  );
}
