"use client";

import { usePathname } from "next/navigation";
import { createContext, use, useState } from "react";
import { cn } from "@/lib/cn";

type SidebarState = { mobileOpen: boolean; collapsed: boolean; toggle: () => void; closeMobile: () => void };

const SidebarContext = createContext<SidebarState | null>(null);

export function useSidebar(): SidebarState {
  const state = use(SidebarContext);
  if (!state) throw new Error("useSidebar must be inside AdminFrame");
  return state;
}

/**
 * Holds the sidebar state and lays out the page. The menu button hides the sidebar on
 * desktop and opens it as a drawer on phones (the drawer closes when the page changes).
 */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const mobileOpen = openedOn === pathname;

  const toggle = () => {
    if (window.matchMedia("(min-width: 1024px)").matches) setCollapsed(!collapsed);
    else setOpenedOn(mobileOpen ? null : pathname);
  };

  return (
    <SidebarContext value={{ mobileOpen, collapsed, toggle, closeMobile: () => setOpenedOn(null) }}>
      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-0" : "lg:pl-72")}>{children}</div>
    </SidebarContext>
  );
}
