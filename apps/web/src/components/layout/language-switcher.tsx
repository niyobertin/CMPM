"use client";

import { Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { localeCookie, localeNames, locales, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { switchLocaleInPath } from "@/lib/localize";

type LanguageSwitcherProps = { current: Locale; label: string; className?: string };

const oneYear = 60 * 60 * 24 * 365;

/** Native select (accessible on every phone) that swaps the URL's locale. */
export function LanguageSwitcher({ current, label, className }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value;
    document.cookie = `${localeCookie}=${next}; path=/; max-age=${oneYear}; samesite=lax`;
    router.replace(switchLocaleInPath(pathname, next));
  }

  return (
    <label className={cn("relative inline-flex items-center", className)}>
      <span className="sr-only">{label}</span>
      <Globe className="pointer-events-none absolute left-2.5 size-4 text-ink-500" aria-hidden />
      <select
        value={current}
        onChange={handleChange}
        className="h-9 cursor-pointer appearance-none rounded-lg border border-ink-100 bg-white pr-3 pl-8 text-sm font-medium text-ink-800 hover:border-brand-300 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none"
      >
        {locales.map((locale) => (
          <option key={locale} value={locale}>
            {localeNames[locale]}
          </option>
        ))}
      </select>
    </label>
  );
}
