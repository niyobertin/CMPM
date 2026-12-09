"use client";

import { ChevronDown } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { useRef, useState } from "react";
import type { HeaderNavEntry } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { NavDropdownPanel } from "./nav-dropdown-panel";
import { ActiveMark, navItemClass } from "./nav-item";
import { isActivePath } from "./nav-links";

type NavDropdownProps = {
  group: Extract<HeaderNavEntry, { kind: "group" }>;
  pathname: string;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** One header group: a disclosure button and its panel of links. */
export function NavDropdown({ group, pathname, isOpen, onOpenChange }: NavDropdownProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [focusFirstOnOpen, setFocusFirstOnOpen] = useState(false);
  const panelId = `nav-menu-${group.id}`;
  const isActive = group.items.some((item) => isActivePath(pathname, item.href));

  function handleTriggerKeyDown(event: React.KeyboardEvent) {
    if (!["Enter", " ", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    if (isOpen && event.key !== "ArrowDown") return onOpenChange(false);
    if (isOpen) return document.getElementById(panelId)?.querySelector("a")?.focus();
    setFocusFirstOnOpen(true);
    onOpenChange(true);
  }

  function handleClick() {
    setFocusFirstOnOpen(false);
    onOpenChange(!isOpen);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key !== "Escape" || !isOpen) return;
    onOpenChange(false);
    triggerRef.current?.focus();
  }

  // Tabbing out of the trigger and panel closes the menu.
  function handleBlur(event: React.FocusEvent) {
    if (isOpen && !event.currentTarget.contains(event.relatedTarget)) onOpenChange(false);
  }

  return (
    <div className="relative" onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={handleClick}
        onKeyDown={handleTriggerKeyDown}
        className={navItemClass({ isActive, isOpen })}
      >
        {group.label}
        <ChevronDown className={cn("size-4 transition-transform duration-200", isOpen && "rotate-180")} aria-hidden />
        {isActive && !isOpen && <ActiveMark />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <NavDropdownPanel id={panelId} items={group.items} pathname={pathname} autoFocus={focusFirstOnOpen} onNavigate={() => onOpenChange(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
