"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { NavMenu } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { duration, ease } from "@/components/motion/tokens";
import { isActivePath } from "./nav-links";

type NavDropdownProps = { menu: NavMenu; triggerClass: string; underline: React.ReactNode };

/**
 * A header group ("About ▾"): opens on hover with a mouse, on click or Enter by keyboard and touch.
 * Closes on Escape, on a click elsewhere, when the pointer leaves, and after navigating.
 */
export function NavDropdown({ menu, triggerClass, underline }: NavDropdownProps) {
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const isOpen = openOn === pathname;
  const setOpen = (open: boolean) => setOpenOn(open ? pathname : null);
  const ref = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const isActive = menu.items.some((item) => isActivePath(pathname, item.href));
  useDismiss(ref, isOpen, () => setOpen(false));

  return (
    <div ref={ref} className="relative" onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)} onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}>
      <button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setOpen(!isOpen)} className={cn(triggerClass, "inline-flex items-center gap-1", isActive ? "text-brand-700" : "text-ink-800 hover:text-brand-700")}>
        {menu.label}
        <ChevronDown className={cn("size-4 transition-transform duration-200", isOpen && "rotate-180")} aria-hidden />
        {isActive && underline}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id={panelId}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: duration.fast, ease: ease.out }}
            // pt-2 bridges the gap so the pointer can travel from the button to the panel without closing it.
            className="absolute top-full left-1/2 z-50 -translate-x-1/2 pt-2"
          >
            <ul className="min-w-56 rounded-xl border border-ink-100 bg-white p-2 shadow-card-hover">
              {menu.items.map((item) => <DropdownLink key={item.href} href={item.href} label={item.label} active={isActivePath(pathname, item.href)} />)}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DropdownLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <li>
      <LocalizedLink
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn("block rounded-lg px-3 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors", active ? "bg-brand-50 text-brand-700" : "text-ink-800 hover:bg-ink-50 hover:text-brand-700")}
      >
        {label}
      </LocalizedLink>
    </li>
  );
}

/** Calls `close` on Escape or a click outside `ref` while open. */
function useDismiss(ref: React.RefObject<HTMLDivElement | null>, isOpen: boolean, close: () => void) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close();
    const onPointer = (event: PointerEvent) => !ref.current?.contains(event.target as Node) && close();
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [ref, isOpen, close]);
}
