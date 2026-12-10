"use client";

import { Menu } from "lucide-react";
import { useSidebar } from "./sidebar-context";

/** Folds the sidebar into icons on desktop; opens it wide over the page on phones. */
export function MenuButton() {
  const { toggle, drawerOpen } = useSidebar();
  return (
    <button type="button" onClick={toggle} aria-label="Toggle navigation" aria-expanded={drawerOpen} className="rounded-lg p-2 text-ink-700 transition-colors hover:bg-ink-50">
      <Menu className="size-6" />
    </button>
  );
}
