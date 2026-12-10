import { ChevronRight, House } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "./localized-link";

/** One step of the path. The last step is the page itself, so it has no link. */
export type Crumb = { label: string; href?: string };

type BreadcrumbsProps = {
  items: Crumb[];
  /** Name of the trail for screen readers ("Breadcrumb", translated). */
  label: string;
  /** "light" on dark photo banners, "dark" on white or grey pages. */
  tone?: "light" | "dark";
  /** Public pages add the language to each link; the dashboard links as they are. */
  localized?: boolean;
  className?: string;
};

const tones = {
  light: { link: "text-white/80 hover:text-white", current: "text-white", separator: "text-white/50" },
  dark: { link: "text-ink-500 hover:text-brand-700", current: "text-ink-900", separator: "text-ink-300" },
};

/**
 * "Home › Our Work › Clean water": where this page sits. The first step shows a house icon,
 * long names are cut short on phones, and the trail scrolls sideways rather than wrapping.
 */
export function Breadcrumbs({ items, label, tone = "dark", localized = true, className }: BreadcrumbsProps) {
  const colours = tones[tone];
  const Anchor = localized ? LocalizedLink : Link;
  return (
    <nav aria-label={label} className={cn("overflow-x-auto text-sm", className)}>
      <ol className="flex items-center gap-1.5 whitespace-nowrap">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <ChevronRight className={cn("size-3.5 shrink-0", colours.separator)} aria-hidden />}
              {isLast || !item.href ? (
                <span aria-current={isLast ? "page" : undefined} className={cn("max-w-48 truncate font-semibold sm:max-w-xs", colours.current)}>{item.label}</span>
              ) : (
                <Anchor href={item.href} className={cn("inline-flex items-center gap-1 rounded transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none", colours.link)}>
                  {index === 0 && <House className="size-3.5 shrink-0" aria-hidden />}
                  {item.label}
                </Anchor>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
