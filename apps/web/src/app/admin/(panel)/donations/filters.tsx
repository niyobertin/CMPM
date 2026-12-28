"use client";

import { Search, ListFilter, HandCoins, CreditCard, CalendarRange, ArrowDownUp } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { paymentMethods } from "@cmp/shared/enums";
import { cn } from "@/lib/cn";
import type { Period, SortOrder } from "@/lib/list-view";
import { inputClass } from "@/components/admin/controls";
import { DateInput } from "@/components/admin/entry-form/picker-inputs";
import { buttonStyles } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { methodLabels } from "../giving-labels";

const periodLabels: Record<Period, string> = {
  all: "All time",
  today: "Today",
  week: "This week",
  month: "This month",
  custom: "Custom range",
};

const sortLabels: Partial<Record<SortOrder, string>> = {
  newest: "Newest first",
  oldest: "Oldest first",
};

type Props = {
  /** The page's current address parameters; the campaign filter is kept as it is. */
  params: Record<string, string | undefined>;
  className?: string;
};

/** Every donation filter on one line: search, status, channel, period (with a custom range) and order. */
export function DonationFilters({ params, className }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const period = (params.period as Period) ?? "all";
  const sort = (params.sort as SortOrder) ?? "newest";

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams();
    // A new filter starts again at page 1.
    for (const [key, value] of Object.entries({ ...params, page: undefined, ...changes })) if (value) next.set(key, value);
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  return (
    <form
      className={cn("mb-4 flex flex-wrap items-center gap-2 transition-opacity", pending && "opacity-60", className)}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        const typed = String(new FormData(event.currentTarget).get("q") ?? "").trim();
        update({ q: typed || undefined });
      }}
    >
      <div className="relative min-w-0 flex-1 basis-56">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
        <input name="q" defaultValue={params.q} placeholder="Reference, sponsor, child or email" aria-label="Search" className={`${inputClass} h-10 pl-9`} />
      </div>
      <Select
        aria-label="Status"
        icon={ListFilter}
        value={params.status ?? ""}
        className="w-44"
        options={[{ value: "", label: "All statuses" }, { value: "pending", label: "Pending" }, { value: "succeeded", label: "Approved" }, { value: "rejected", label: "Rejected" }, { value: "failed", label: "Failed" }, { value: "cancelled", label: "Cancelled" }, { value: "reversed", label: "Reversed" }]}
        onChange={(value) => update({ status: value || undefined })}
      />
      <Select
        aria-label="Type"
        icon={HandCoins}
        value={params.scope ?? ""}
        className="w-44"
        options={[{ value: "", label: "All payments" }, { value: "sponsorship", label: "Sponsorships" }]}
        onChange={(value) => update({ scope: value || undefined })}
      />
      <Select
        aria-label="Channel"
        icon={CreditCard}
        value={params.method ?? ""}
        className="w-44"
        options={[{ value: "", label: "All channels" }, ...paymentMethods.map((m) => ({ value: m, label: methodLabels[m] }))]}
        onChange={(value) => update({ method: value || undefined })}
      />
      <Select
        aria-label="Time period"
        icon={CalendarRange}
        value={period}
        className="w-44"
        options={(Object.keys(periodLabels) as Period[]).map((p) => ({ value: p, label: periodLabels[p] }))}
        onChange={(value) =>
          update({
            period: value === "all" ? undefined : value,
            from: value === "custom" ? params.from : undefined,
            to: value === "custom" ? params.to : undefined,
          })
        }
      />
      {period === "custom" && (
        <div className="flex items-center gap-2">
          <DateInput aria-label="From" value={params.from ?? ""} max={params.to} onChange={(e) => update({ from: e.target.value || undefined })} className="w-32" />
          <span className="text-caption text-ink-500">to</span>
          <DateInput aria-label="To" value={params.to ?? ""} min={params.from} onChange={(e) => update({ to: e.target.value || undefined })} className="w-32" />
        </div>
      )}
      <Select
        aria-label="Order"
        icon={ArrowDownUp}
        value={sort}
        className="w-44"
        options={[...(Object.keys(sortLabels) as SortOrder[]).map((s) => ({ value: s as string, label: sortLabels[s] ?? s })), { value: "amount_desc", label: "Largest first" }, { value: "amount_asc", label: "Smallest first" }]}
        onChange={(value) => update({ sort: value === "newest" ? undefined : value })}
      />
      <button type="submit" className={buttonStyles({ size: "sm", className: "h-10" })}>
        Filter
      </button>
    </form>
  );
}
