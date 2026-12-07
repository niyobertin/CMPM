"use client";

import { Menu } from "lucide-react";
import { useSidebar } from "./sidebar-context";

export function MenuButton() {
  const { toggle, mobileOpen } = useSidebar();
  return (
    <button type="button" onClick={toggle} aria-label="Toggle navigation" aria-expanded={mobileOpen} className="rounded-lg p-2 text-ink-700 transition-colors hover:bg-ink-50">
      <Menu className="size-6" />
    </button>
  );
}
