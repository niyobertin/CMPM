"use client";

import { Globe } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { localeCookie, localeNames, locales, type Locale } from "@/i18n/config";
import { cn } from "@/lib/cn";
import { switchLocaleInPath } from "@/lib/localize";
import { Select } from "@/components/ui/select";

type LanguageSwitcherProps = { current: Locale; label: string; className?: string };

const oneYear = 60 * 60 * 24 * 365;

/** Custom dropdown that swaps the URL's locale and remembers the choice. */
export function LanguageSwitcher({ current, label, className }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  function handleChange(next: string) {
    document.cookie = `${localeCookie}=${next}; path=/; max-age=${oneYear}; samesite=lax`;
    router.replace(switchLocaleInPath(pathname, next));
  }

  return (
    <div className={cn("relative inline-flex w-40 items-center", className)}>
      <Globe className="pointer-events-none absolute left-2.5 z-10 size-4 text-ink-500 over-hero:text-white" aria-hidden />
      <Select
        value={current}
        onChange={handleChange}
        aria-label={label}
        options={locales.map((locale) => ({ value: locale, label: localeNames[locale] }))}
        className="w-full"
        triggerClassName="min-h-9 py-1.5 pl-8 over-hero:border-white/40 over-hero:bg-transparent over-hero:text-white"
      />
    </div>
  );
}
