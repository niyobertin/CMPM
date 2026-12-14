import { Check } from "lucide-react";
import { cn } from "@/lib/cn";

/** Step dots: amount (when the donor chooses it), details, payment. */
export function StepIndicator({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="mb-8 flex items-center gap-2">
      {labels.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors",
                done ? "bg-brand-600 text-white" : active ? "bg-accent-700 text-white" : "bg-ink-100 text-ink-500",
              )}
            >
              {done ? <Check className="size-4" aria-hidden /> : index + 1}
            </span>
            <span className={cn("hidden text-sm font-semibold sm:block", active ? "text-ink-900" : "text-ink-500")}>{label}</span>
            {index < labels.length - 1 && <span className="h-0.5 flex-1 rounded bg-ink-100" aria-hidden />}
          </li>
        );
      })}
    </ol>
  );
}
