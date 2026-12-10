"use client";

import { ArrowDownUp, CalendarRange, ListFilter } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/cn";
import type { Period, SortOrder } from "@/lib/list-view";
import { Select, type SelectOption } from "@/components/ui/select";
import { DateInput } from "./entry-form/picker-inputs";

const periodLabels: Record<Period, string> = { all: "All time", today: "Today", week: "This week", month: "This month", custom: "Custom range" };
const sortLabels: Record<SortOrder, string> = { manual: "Website order", newest: "Newest first", oldest: "Oldest first" };

type Props = {
  /** The page's current address parameters; other filters on the page are kept. */
  params: Record<string, string | undefined>;
  shown: number;
  total: number;
  /** Offer "Website order" (the order set with the arrows) as the first sort. */
  manualOrder?: boolean;
  /** Status choices for a "Status" dropdown (address key "status"); "All statuses" is added first. */
  statuses?: SelectOption[];
  /** What the dates are, e.g. "created" or "settled": shown in the count line. */
  dateLabel?: string;
};

/** One bar of dropdowns: status, time period (with a custom range) and newest/oldest sorting. */
export function ListControls({ params, shown, total, manualOrder, statuses, dateLabel }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const period = (params.period as Period) ?? "all";
  const sorts: SortOrder[] = manualOrder ? ["manual", "newest", "oldest"] : ["newest", "oldest"];

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams();
    // A new filter starts again at page 1.
    for (const [key, value] of Object.entries({ ...params, page: undefined, ...changes })) if (value) next.set(key, value);
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  return (
    <div className={cn("mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-ink-100 bg-white p-3 whitespace-nowrap shadow-xs transition-opacity", pending && "opacity-60")} aria-busy={pending}>
      {statuses && (
        <Labelled icon={ListFilter} label="Status">
          <Select aria-label="Status" value={params.status ?? ""} className="w-44" options={[{ value: "", label: "All statuses" }, ...statuses]} onChange={(value) => update({ status: value || undefined })} />
        </Labelled>
      )}
      <Labelled icon={CalendarRange} label="Period">
        <Select aria-label="Time period" value={period} className="w-44" options={(Object.keys(periodLabels) as Period[]).map((p) => ({ value: p, label: periodLabels[p] }))}
          onChange={(p) => update({ period: p === "all" ? undefined : p, from: p === "custom" ? params.from : undefined, to: p === "custom" ? params.to : undefined })} />
      </Labelled>
      {period === "custom" && <CustomRange from={params.from} to={params.to} onChange={(from, to) => update({ from, to })} />}
      <Labelled icon={ArrowDownUp} label="Sort">
        <Select aria-label="Sort" value={params.sort ?? sorts[0]} className="w-44" options={sorts.map((s) => ({ value: s, label: sortLabels[s] }))}
          onChange={(value) => update({ sort: value === sorts[0] ? undefined : value })} />
      </Labelled>
      <p className="ml-auto text-caption text-ink-500" aria-live="polite">
        {shown === total ? `${total} ${total === 1 ? "item" : "items"}` : `${shown} of ${total}`}
        {period !== "all" && dateLabel && ` · by date ${dateLabel}`}
      </p>
    </div>
  );
}

function Labelled({ icon: Icon, label, children }: { icon: typeof ListFilter; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="size-4 shrink-0 text-ink-400" aria-hidden />
      <span className="hidden text-caption font-semibold text-ink-600 sm:inline">{label}</span>
      {children}
    </div>
  );
}

function CustomRange({ from, to, onChange }: { from?: string; to?: string; onChange: (from?: string, to?: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <DateInput aria-label="From" value={from ?? ""} max={to} onChange={(e) => onChange(e.target.value || undefined, to)} className="w-40" />
      <span className="text-caption text-ink-500">to</span>
      <DateInput aria-label="To" value={to ?? ""} min={from} onChange={(e) => onChange(from, e.target.value || undefined)} className="w-40" />
    </div>
  );
}
