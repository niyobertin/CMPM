"use client";

import { Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { localeCookie, localeNames, locales, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { switchLocaleInPath } from "@/lib/localize";
import { Select } from "@/components/ui/select";

/** `compact` shows the language code ("RW") on the trigger so the desktop header fits in every language. */
type LanguageSwitcherProps = { current: Locale; label: string; compact?: boolean; className?: string };

const oneYear = 60 * 60 * 24 * 365;

/** Custom dropdown that swaps the URL's locale and remembers the choice. */
export function LanguageSwitcher({ current, label, compact, className }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  function handleChange(next: string) {
    document.cookie = `${localeCookie}=${next}; path=/; max-age=${oneYear}; samesite=lax`;
    router.replace(switchLocaleInPath(pathname, next));
  }

  return (
    <div className={cn("relative inline-flex items-center", compact ? "w-28" : "w-40", className)}>
      <Globe className="pointer-events-none absolute left-3 z-10 size-5 text-ink-500 over-hero:text-white" aria-hidden />
      <Select
        value={current}
        onChange={handleChange}
        aria-label={label}
        options={locales.map((locale) => ({ value: locale, label: localeNames[locale], short: compact ? locale.toUpperCase() : undefined }))}
        className="w-full"
        triggerClassName={cn("pl-9 over-hero:border-white/40 over-hero:bg-transparent over-hero:text-white", compact ? "min-h-11 py-2 font-medium" : "min-h-9 py-1.5")}
        // The compact trigger only shows "RW"; the open list needs room for full names like "Ikinyarwanda".
        listClassName={compact ? "left-auto w-48" : undefined}
      />
    </div>
  );
}
