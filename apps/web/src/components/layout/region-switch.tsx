"use client";

import { Check, ChevronDown, Globe, Search } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { countryCodes, countryName, flagOf, isCountryCode } from "@cmp/shared/countries";
import { countryCookie, geoCookie, regionCookie, regionForCountry, type Region } from "@cmp/shared/region";
import { cn } from "@/lib/cn";

type Labels = { label: string; choose: string; international: string; searchCountry: string; noCountry: string };
type Props = {
  region: Region;
  labels: Labels;
  /** "dark" is for the navy footer; "inline" opens the list in the page flow (mobile drawer). */
  tone?: "light" | "dark" | "inline";
  className?: string;
};

const YEAR = 60 * 60 * 24 * 365;
const HOME_COUNTRY = "RW";
/** Width of the open list in px (Tailwind `w-72`). */
const LIST_WIDTH = 288;

function readCookie(name: string): string | undefined {
  return document.cookie.split("; ").find((part) => part.startsWith(`${name}=`))?.split("=")[1];
}

/** Remembers the visitor's own country (it beats automatic detection). */
function saveCountry(code: string) {
  document.cookie = `${countryCookie}=${code}; path=/; max-age=${YEAR}; samesite=lax`;
  document.cookie = `${regionCookie}=; path=/; max-age=0`;
}

/**
 * The visitor's country for the label: the one they picked, else the one detected from their connection.
 * It must agree with the region being served, otherwise the region decides (Rwanda or no country).
 */
function visitorCountry(region: Region): string | null {
  const known = [readCookie(countryCookie), readCookie(geoCookie)].map((value) => value?.toUpperCase()).find(isCountryCode) ?? null;
  if (known && regionForCountry(known) === region) return known;
  return region === "rwanda" ? HOME_COUNTRY : null;
}

const noopSubscribe = () => () => {};

/** Every country in the reader's language, Rwanda first. */
function useCountries(lang: string): { code: string; name: string }[] {
  return useMemo(() => {
    const all = countryCodes.map((code) => ({ code, name: countryName(code, lang) }));
    const rest = all.filter((country) => country.code !== HOME_COUNTRY).sort((a, b) => a.name.localeCompare(b.name, lang));
    return [...all.filter((country) => country.code === HOME_COUNTRY), ...rest];
  }, [lang]);
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Closes the open list on an outside tap or Escape. */
function useDismiss(open: boolean, root: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, [open, root, close]);
}

/**
 * Country selector: starts on the visitor's detected country, and lets them pick another. Rwanda gets the Ministry
 * site with mobile money; every other country gets International with card payments.
 */
export function RegionSwitch({ region, labels, tone = "light", className }: Props) {
  const { lang = "en" } = useParams<{ lang: string }>();
  const countries = useCountries(lang);
  const detected = useSyncExternalStore(noopSubscribe, () => visitorCountry(region), () => (region === "rwanda" ? HOME_COUNTRY : null));
  const [chosen, setChosen] = useState<string | null>(null);
  const current = chosen ?? detected;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [alignRight, setAlignRight] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();
  const closeList = () => setOpen(false);
  useDismiss(open, root, closeList);

  const pick = (code: string) => {
    saveCountry(code);
    if (regionForCountry(code) !== region) return window.location.reload();
    setChosen(code);
    setOpen(false);
    setQuery("");
  };

  /** The list opens toward the side of the trigger that has room for it. */
  const toggle = (trigger: HTMLElement | null) => {
    if (trigger) setAlignRight(trigger.getBoundingClientRect().left + LIST_WIDTH > window.innerWidth - 8);
    setOpen(!open);
  };

  const shown = query ? countries.filter((country) => plain(country.name).includes(plain(query))) : countries;
  const text = current ? countryName(current, lang) : labels.international;
  const dark = tone === "dark";
  const inline = tone === "inline";
  return (
    <div ref={root} className={cn("relative", className)}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-label={`${labels.label}: ${text}`} onClick={() => toggle(root.current)}
        className={cn("inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none",
          inline ? "w-full text-ink-700 hover:bg-ink-50" : dark ? "text-white hover:text-accent-400" : "text-ink-900 hover:bg-ink-50 over-hero:text-white over-hero:hover:bg-white/10")}>
        {current ? <span aria-hidden className="text-base leading-none">{flagOf(current)}</span> : <Globe className="size-4" aria-hidden />}
        <span>{text}</span>
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className={cn("rounded-xl bg-white p-2 text-ink-900 ring-1 ring-ink-100", inline ? "mt-1" : "absolute z-50 w-72 shadow-card-hover", !inline && (dark ? "bottom-full mb-2" : "top-full mt-2"), !inline && (alignRight ? "right-0" : "left-0"))}>
          <label className="relative mb-2 block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={labels.searchCountry} aria-label={labels.searchCountry} autoFocus={!inline}
              className="w-full rounded-lg border border-ink-200 py-2 pr-3 pl-9 text-sm focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none" />
          </label>
          <ul id={listId} role="listbox" aria-label={labels.choose} className="max-h-64 overflow-y-auto">
            {shown.map((country) => (
              <li key={country.code} role="option" aria-selected={country.code === current}>
                <button type="button" onClick={() => pick(country.code)}
                  className={cn("flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold", country.code === current ? "bg-brand-50 text-brand-700" : "hover:bg-ink-50")}>
                  <span aria-hidden className="text-base leading-none">{flagOf(country.code)}</span>
                  <span className="flex-1">{country.name}</span>
                  {country.code === current && <Check className="size-4" aria-hidden />}
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="px-3 py-2 text-sm text-ink-500">{labels.noCountry}</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
