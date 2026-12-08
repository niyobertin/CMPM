"use client";

import { FileText, Mail, Search, UserCog, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { searchAdmin, type SearchHit } from "@/app/admin/(panel)/search-action";
import { cn } from "@/lib/cn";

const kindIcons: Record<SearchHit["kind"], LucideIcon> = { content: FileText, message: Mail, staff: UserCog };

/** Header search: content, messages and staff. ⌘K / Ctrl+K focuses it; arrows and Enter pick a result. */
export function SearchBox() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const search = (value: string) => {
    setQuery(value);
    setOpen(true);
    setActive(0);
    if (value.trim().length < 2) return setHits([]);
    startTransition(async () => setHits(await searchAdmin(value)));
  };

  const go = (hit: SearchHit | undefined) => {
    if (!hit) return;
    setOpen(false);
    setQuery("");
    router.push(hit.href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") setActive((i) => Math.min(i + 1, hits.length - 1));
    else if (event.key === "ArrowUp") setActive((i) => Math.max(i - 1, 0));
    else if (event.key === "Enter") go(hits[active]);
    else if (event.key === "Escape") input.current?.blur();
    else return;
    event.preventDefault();
  };

  return (
    <div className="relative w-full max-w-xl">
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-400" aria-hidden />
      <input
        ref={input}
        type="search"
        value={query}
        onChange={(event) => search(event.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={onKeyDown}
        placeholder="Search content, messages, staff…"
        aria-label="Search the dashboard"
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls="admin-search-results"
        className="h-11 w-full rounded-xl border border-ink-200 bg-ink-50/60 pr-16 pl-11 text-body text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-ink-200 bg-white px-1.5 py-0.5 font-sans text-caption text-ink-500 sm:block">⌘ K</kbd>
      {open && query.trim().length >= 2 && (
        <ul id="admin-search-results" role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-ink-100 bg-white p-1.5 shadow-card-hover">
          {hits.map((hit, index) => {
            const Icon = kindIcons[hit.kind];
            return (
              <li key={`${hit.href}-${index}`} role="option" aria-selected={index === active}>
                <button type="button" onMouseDown={() => go(hit)} onMouseEnter={() => setActive(index)}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left", index === active && "bg-brand-50")}>
                  <Icon className="size-4 shrink-0 text-ink-400" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate text-body font-semibold text-ink-900">{hit.title}</span>
                    <span className="block truncate text-caption text-ink-500">{hit.subtitle}</span>
                  </span>
                </button>
              </li>
            );
          })}
          {hits.length === 0 && <li className="px-3 py-6 text-center text-body text-ink-500">{pending ? "Searching…" : "No results"}</li>}
        </ul>
      )}
    </div>
  );
}
