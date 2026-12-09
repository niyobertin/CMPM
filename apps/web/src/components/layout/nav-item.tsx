import { cn } from "@/lib/cn";

type NavItemState = { isActive: boolean; isOpen?: boolean };

/** Shared look for desktop header triggers and direct links: a soft pill when open or hovered. */
export function navItemClass({ isActive, isOpen }: NavItemState) {
  return cn(
    "relative inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold whitespace-nowrap transition-colors",
    "focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none",
    isOpen ? "bg-accent-50" : "hover:bg-ink-50",
    isActive ? "text-brand-700" : "text-ink-900",
  );
}

/** Small orange bar under the entry that holds the current page. */
export function ActiveMark() {
  return <span aria-hidden className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-accent-500" />;
}
