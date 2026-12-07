import { cn } from "@/lib/cn";

const tones = {
  brand: "bg-brand-50 text-brand-800",
  accent: "bg-accent-600 text-white",
  neutral: "bg-ink-50 text-ink-700",
} as const;

type BadgeProps = { children: React.ReactNode; tone?: keyof typeof tones; className?: string };

export function Badge({ children, tone = "brand", className }: BadgeProps) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}
