"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { brands, regionCookie, regions, type Region } from "@cmp/shared/region";
import { cn } from "@/lib/cn";

type Labels = { label: string; choose: string; rwanda: string; international: string };
type Props = {
  region: Region;
  labels: Labels;
  /** "dark" is for the navy footer; "inline" lists both options plainly (mobile drawer). */
  tone?: "light" | "dark" | "inline";
  className?: string;
};

const YEAR = 60 * 60 * 24 * 365;

/** Remembers the visitor's own choice (it beats automatic detection) and reloads so the right brand is served. */
function choose(next: Region, current: Region) {
  if (next === current) return;
  document.cookie = `${regionCookie}=${next}; path=/; max-age=${YEAR}; samesite=lax`;
  window.location.reload();
}

/** Small region selector: Rwanda (Comfort My People Ministry) or International. Only names change; giving stays the same. */
export function RegionSwitch({ region, labels, tone = "light", className }: Props) {
  const options = regions.map((value) => ({ value, text: value === "rwanda" ? labels.rwanda : labels.international }));
  if (tone === "inline") return <InlineOptions region={region} labels={labels} options={options} className={className} />;
  return <MenuOptions region={region} labels={labels} options={options} tone={tone} className={className} />;
}

type Option = { value: Region; text: string };

/** The region, with the name of the organisation that serves it ("Rwanda · Comfort My People Ministry"). */
function OptionText({ option }: { option: Option }) {
  return (
    <span className="flex flex-col">
      <span>{option.text}</span>
      <span className="text-xs font-medium text-ink-500">{brands[option.value].name}</span>
    </span>
  );
}

function InlineOptions({ region, labels, options, className }: { region: Region; labels: Labels; options: Option[]; className?: string }) {
  return (
    <div role="radiogroup" aria-label={labels.choose} className={cn("flex flex-col gap-1", className)}>
      <p className="mb-1 flex items-center gap-2 px-3 text-xs font-semibold tracking-wide text-ink-500 uppercase"><Globe className="size-4" aria-hidden />{labels.label}</p>
      {options.map((option) => (
        <button key={option.value} type="button" role="radio" aria-checked={option.value === region} onClick={() => choose(option.value, region)}
          className={cn("flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-semibold", option.value === region ? "bg-brand-50 text-brand-700" : "text-ink-700 hover:bg-ink-50")}>
          <OptionText option={option} />
          {option.value === region && <Check className="size-4" aria-hidden />}
        </button>
      ))}
    </div>
  );
}

function MenuOptions({ region, labels, options, tone, className }: { region: Region; labels: Labels; options: Option[]; tone: "light" | "dark"; className?: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const current = options.find((option) => option.value === region)!;

  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const dark = tone === "dark";
  return (
    <div ref={root} className={cn("relative", className)}>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} aria-label={`${labels.label}: ${current.text}`} onClick={() => setOpen(!open)}
        className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none",
          dark ? "text-white hover:text-accent-400" : "text-ink-900 hover:bg-ink-50 over-hero:text-white over-hero:hover:bg-white/10")}>
        <Globe className="size-4" aria-hidden />
        <span>{current.text}</span>
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label={labels.choose}
          className={cn("absolute z-50 min-w-64 rounded-xl bg-white p-1.5 text-ink-900 shadow-card-hover ring-1 ring-ink-100", dark ? "bottom-full mb-2 left-0" : "top-full right-0 mt-2")}>
          {options.map((option) => (
            <button key={option.value} type="button" role="menuitemradio" aria-checked={option.value === region} onClick={() => choose(option.value, region)}
              className={cn("flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold", option.value === region ? "bg-brand-50 text-brand-700" : "hover:bg-ink-50")}>
              <OptionText option={option} />
              {option.value === region && <Check className="size-4" aria-hidden />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
