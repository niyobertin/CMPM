"use client";

import { locales, localeNames, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";

type LocaleTabsProps = { active: Locale; onChange: (locale: Locale) => void; missing: Record<Locale, number> };

/** Language switcher for the editor. A badge shows how many fields still need translating. */
export function LocaleTabs({ active, onChange, missing }: LocaleTabsProps) {
  return (
    <div role="tablist" aria-label="Editing language" className="flex flex-wrap gap-1 rounded-xl bg-ink-100 p-1">
      {locales.map((locale) => (
        <button
          key={locale}
          type="button"
          role="tab"
          aria-selected={active === locale}
          onClick={() => onChange(locale)}
          className={cn(
            "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
            active === locale ? "bg-white text-ink-900 shadow-xs" : "text-ink-600 hover:text-ink-900",
          )}
        >
          <span className="uppercase">{locale}</span>
          <span className="hidden font-normal sm:inline">{localeNames[locale]}</span>
          {missing[locale] > 0 && (
            <span className="rounded-full bg-accent-500/15 px-1.5 text-xs text-accent-700" title={`${missing[locale]} field(s) not translated yet`}>
              {missing[locale]}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
