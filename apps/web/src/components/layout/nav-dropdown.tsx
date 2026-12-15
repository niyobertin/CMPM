"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NavLink } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { isActivePath } from "@/lib/nav";
import { duration, ease } from "@/components/motion/tokens";
import { LocalizedLink } from "@/components/ui/localized-link";

/** Grace period so the pointer can travel from the label to the submenu. */
const CLOSE_DELAY = 150;

/** Top-level link that also opens a small submenu of its main sections. */
export function NavDropdown({ link }: { link: NavLink }) {
  const pathname = usePathname();
  const { isOpen, setIsOpen, open, closeSoon } = useHoverMenu();
  const container = useRef<HTMLDivElement>(null);
  const isActive = isActivePath(pathname, link.href) || Boolean(link.children?.some((child) => isActivePath(pathname, child.href, child.exact)));

  useCloseOnOutsideClick(isOpen, container, setIsOpen);

  return (
    <div
      ref={container}
      className="relative"
      onMouseEnter={open}
      onMouseLeave={closeSoon}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setIsOpen(false);
      }}
    >
      <div className="flex items-center">
        <LocalizedLink
          href={link.href}
          aria-current={isActive ? "page" : undefined}
          className={cn(
            "rounded-md px-2.5 py-2 text-base font-medium transition-colors",
            isActive
              ? "text-brand-700 over-hero:text-white"
              : "text-ink-900 hover:text-brand-600 over-hero:text-white/85 over-hero:hover:text-white",
          )}
        >
          {link.label}
        </LocalizedLink>
        <button
          type="button"
          aria-label={link.label}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((open) => !open)}
          className="-ml-1 inline-flex size-8 items-center justify-center rounded-md text-ink-600 transition-colors hover:text-brand-700 over-hero:text-white/85 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none"
        >
          <ChevronDown className={cn("size-4 transition-transform duration-200", isOpen && "rotate-180")} aria-hidden />
        </button>
      </div>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: duration.fast, ease: ease.out }}
            className="absolute top-full left-0 z-50 mt-2 w-64 rounded-xl border border-ink-100 bg-white p-2 shadow-card-hover before:absolute before:inset-x-0 before:-top-2 before:h-2 before:content-['']"
          >
            {link.children?.map((child) => (
              <LocalizedLink
                key={child.href}
                href={child.href}
                className={cn(
                  "block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActivePath(pathname, child.href, child.exact)
                    ? "bg-brand-50 text-brand-700"
                    : "text-ink-700 hover:bg-sand-50 hover:text-brand-700",
                )}
              >
                {child.label}
              </LocalizedLink>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Open on hover; delay closing so crossing the gap to the submenu keeps it open. */
function useHoverMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  return {
    isOpen,
    setIsOpen,
    open: () => {
      cancelClose();
      setIsOpen(true);
    },
    closeSoon: () => {
      cancelClose();
      closeTimer.current = setTimeout(() => setIsOpen(false), CLOSE_DELAY);
    },
  };
}

/** Close the menu when clicking anywhere else or pressing Escape. */
function useCloseOnOutsideClick(
  isOpen: boolean,
  container: React.RefObject<HTMLDivElement | null>,
  setIsOpen: (open: boolean) => void,
) {
  useEffect(() => {
    if (!isOpen) return;
    const handlePointer = (event: MouseEvent) => {
      if (!container.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, container, setIsOpen]);
}
