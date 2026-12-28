"use client";

import { Search, ListFilter, CreditCard, HandCoins } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { inputClass } from "@/components/admin/controls";
import { DateInput } from "@/components/admin/entry-form/picker-inputs";
import { buttonStyles } from "@/components/ui/button";
import { Select, type SelectOption } from "@/components/ui/select";
import { cn } from "@/lib/cn";

export type QueryFilterField = {
  key: string;
  label: string;
  options: SelectOption[];
  width?: string;
  /** A name, not a component: server pages pass these fields to this client form. */
  icon?: keyof typeof icons;
};

const icons = { filter: ListFilter, channel: CreditCard, purpose: HandCoins };

type Props = {
  params: Record<string, string | undefined>;
  fields?: QueryFilterField[];
  placeholder?: string;
  className?: string;
  /** Adds From and To dates (?from=&to=), applied with the button. */
  dates?: boolean;
  /** Set to false where there is nothing to search. */
  search?: boolean;
};

/**
 * Search + dropdown filters backed by the page's address (?q=&status=…). Changing a filter
 * resets to page 1 and keeps every other parameter, so filters work with the server list.
 */
export function QueryFilters({ params, fields = [], placeholder = "Search", className, dates, search = true }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function update(changes: Record<string, string | undefined>) {
    const next = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...params, page: undefined, ...changes })) {
      if (value) next.set(key, value);
    }
    startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  }

  return (
    <form
      className={cn("mb-4 flex flex-wrap items-center gap-2 transition-opacity", pending && "opacity-60", className)}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const typed = (name: string) => String(form.get(name) ?? "").trim() || undefined;
        update({ ...(search && { q: typed("q") }), ...(dates && { from: typed("from"), to: typed("to") }) });
      }}
    >
      {search && (
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
          <input
            key={params.q ?? ""}
            name="q"
            defaultValue={params.q}
            placeholder={placeholder}
            aria-label={placeholder}
            className={`${inputClass} h-10 pl-9`}
          />
        </div>
      )}
      {dates && (["from", "to"] as const).map((name) => (
        <label key={name} className="flex items-center gap-1.5 text-caption font-semibold text-ink-600">
          {name === "from" ? "From" : "To"}
          <DateInput key={params[name] ?? ""} name={name} defaultValue={params[name]} className="h-10 w-40" />
        </label>
      ))}
      {fields.map((field) => (
        <Select
          key={field.key}
          aria-label={field.label}
          icon={icons[field.icon ?? "filter"]}
          value={params[field.key] ?? ""}
          options={field.options}
          className={field.width ?? "w-44"}
          onChange={(value) => update({ [field.key]: value || undefined })}
        />
      ))}
      <button type="submit" className={buttonStyles({ size: "sm", className: "h-10" })}>{search ? "Search" : "Apply"}</button>
    </form>
  );
}
