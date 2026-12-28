"use client";

import { CheckCheck, Search, ListFilter, CalendarRange } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { Select } from "@/components/ui/select";
import { markAllReadAction } from "./actions";

const statusOptions = [{ value: "", label: "All status" }, { value: "unread", label: "Unread" }, { value: "read", label: "Read" }, { value: "archived", label: "Archived" }];
const rangeOptions = [{ value: "", label: "All time" }, { value: "today", label: "Today" }, { value: "7d", label: "Last 7 days" }, { value: "30d", label: "Last 30 days" }];

/** Search and dropdown filters; they write the address, so a filtered list can be shared and survives a refresh. */
export function Filters({ params }: { params: Record<string, string | undefined> }) {
  const router = useRouter();
  const pathname = usePathname();
  const [text, setText] = useState(params.q ?? "");
  const [pending, startTransition] = useTransition();

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, page: undefined, ...changes })) if (value) next.set(key, value);
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2" aria-busy={pending}>
      <form onSubmit={(event) => { event.preventDefault(); update({ q: text.trim() || undefined }); }} className="relative w-full sm:w-64" role="search">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
        <input value={text} onChange={(event) => setText(event.target.value)} placeholder="Search notifications…" aria-label="Search notifications" maxLength={80} className="h-10 w-full rounded-lg border border-ink-200 bg-white pr-3 pl-9 text-body focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none" />
      </form>
      <Select aria-label="Status" icon={ListFilter} value={params.status ?? ""} className="w-44" options={statusOptions} onChange={(value) => update({ status: value || undefined })} />
      <Select aria-label="Time" icon={CalendarRange} value={params.range ?? ""} className="w-44" options={rangeOptions} onChange={(value) => update({ range: value || undefined })} />
      <ActionButton action={markAllReadAction} success="All notifications marked as read" variant="outline" className="ml-auto h-10 border-ink-200 px-3 text-caption text-ink-800"><CheckCheck className="size-4" aria-hidden /> Mark all as read</ActionButton>
    </div>
  );
}
