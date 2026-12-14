"use client";

import { CalendarRange } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Period } from "@/lib/list-view";
import { cn } from "@/lib/cn";
import { Select } from "@/components/ui/select";
import { DateInput } from "./entry-form/picker-inputs";

const periodLabels: Record<Period, string> = {
  all: "All time",
  today: "Today",
  week: "This week",
  month: "This month",
  custom: "Custom range",
};

type Props = {
  /** The page's current address parameters; other choices on the page are kept. */
  params: Record<string, string | undefined>;
  className?: string;
};

/** Just the time filter, for pages that only need a period (and an optional custom range). */
export function PeriodFilter({ params, className }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const period = (params.period as Period) ?? "all";

  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    // A new period starts again at page 1.
    for (const [key, value] of Object.entries({ ...params, page: undefined, ...changes })) if (value) next.set(key, value);
    start(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 transition-opacity",
        pending && "opacity-60",
        className,
      )}
      aria-busy={pending}
    >
      <CalendarRange className="size-4 shrink-0 text-ink-400" aria-hidden />
      <Select
        aria-label="Time period"
        value={period}
        className="w-40"
        options={(Object.keys(periodLabels) as Period[]).map((p) => ({ value: p, label: periodLabels[p] }))}
        onChange={(p) =>
          update({
            period: p === "all" ? undefined : p,
            from: p === "custom" ? params.from : undefined,
            to: p === "custom" ? params.to : undefined,
          })
        }
      />
      {period === "custom" && (
        <div className="flex items-center gap-2">
          <DateInput
            aria-label="From"
            value={params.from ?? ""}
            max={params.to}
            onChange={(e) => update({ from: e.target.value || undefined, to: params.to })}
            className="w-36"
          />
          <span className="text-caption text-ink-500">to</span>
          <DateInput
            aria-label="To"
            value={params.to ?? ""}
            min={params.from}
            onChange={(e) => update({ from: params.from, to: e.target.value || undefined })}
            className="w-36"
          />
        </div>
      )}
    </div>
  );
}
