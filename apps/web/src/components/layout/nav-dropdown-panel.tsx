"use client";

import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import type { HeaderMenuLink } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { duration, ease } from "@/components/motion/tokens";
import { NavIcon } from "./nav-icon";
import { isActivePath } from "./nav-links";

type NavDropdownPanelProps = {
  id: string;
  items: HeaderMenuLink[];
  pathname: string;
  autoFocus: boolean;
  onNavigate: () => void;
};

/** Rounded panel under an open header trigger, with a pointer arrow and arrow-key navigation. */
export function NavDropdownPanel({ id, items, pathname, autoFocus, onNavigate }: NavDropdownPanelProps) {
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (autoFocus) listRef.current?.querySelector("a")?.focus();
  }, [autoFocus]);

  return (
    // The outer box centres the panel; the inner one animates, so the two transforms never clash.
    <div className="absolute top-full left-1/2 z-50 -translate-x-1/2 pt-5">
      <motion.div
        id={id}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: duration.fast, ease: ease.out }}
        className="relative w-max max-w-sm rounded-xl bg-white p-2 shadow-card-hover"
      >
        <span aria-hidden className="absolute -top-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 rounded-xs border-t border-l border-ink-100 bg-white" />
        <ul ref={listRef} onKeyDown={moveFocus} className="relative divide-y divide-ink-100">
          {items.map((item) => (
            <li key={item.href} className="py-1 first:pt-0 last:pb-0">
              <PanelLink item={item} isActive={isActivePath(pathname, item.href)} onNavigate={onNavigate} />
            </li>
          ))}
        </ul>
      </motion.div>
    </div>
  );
}

type PanelLinkProps = { item: HeaderMenuLink; isActive: boolean; onNavigate: () => void };

function PanelLink({ item, isActive, onNavigate }: PanelLinkProps) {
  return (
    <LocalizedLink
      href={item.href}
      onClick={onNavigate}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-start gap-4 rounded-lg px-4 py-3 transition-colors hover:bg-sand-50",
        "focus-visible:bg-sand-50 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none",
      )}
    >
      <NavIcon name={item.icon} className={cn("mt-0.5 size-6", isActive ? "text-brand-700" : "text-ink-800")} />
      <span>
        <span className={cn("block font-display font-bold", isActive ? "text-brand-700" : "text-ink-900")}>{item.label}</span>
        <span className="block text-sm text-ink-600">{item.description}</span>
      </span>
    </LocalizedLink>
  );
}

const focusSteps: Record<string, (index: number, count: number) => number> = {
  ArrowDown: (index, count) => (index + 1) % count,
  ArrowUp: (index, count) => (index - 1 + count) % count,
  Home: () => 0,
  End: (_index, count) => count - 1,
};

/** Arrow keys, Home and End move focus between the panel's links. */
function moveFocus(event: React.KeyboardEvent<HTMLUListElement>) {
  const step = focusSteps[event.key];
  if (!step) return;
  event.preventDefault();
  const links = Array.from(event.currentTarget.querySelectorAll("a"));
  const index = links.indexOf(document.activeElement as HTMLAnchorElement);
  links[step(index, links.length)]?.focus();
}
