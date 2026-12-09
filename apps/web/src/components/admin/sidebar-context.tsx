"use client";

import { createContext, use } from "react";
import { rail } from "@/components/ui/rail";
import { useRail } from "@/components/ui/use-rail";

type SidebarState = ReturnType<typeof useRail>;

const SidebarContext = createContext<SidebarState | null>(null);

export function useSidebar(): SidebarState {
  const state = use(SidebarContext);
  if (!state) throw new Error("useSidebar must be inside AdminFrame");
  return state;
}

/**
 * Holds the sidebar state and lays out the page. The menu button folds the sidebar into
 * an icon rail on desktop; phones always keep the icon rail and the button opens it wide.
 */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  const state = useRail();
  return (
    <SidebarContext value={state}>
      <div {...state.frameProps} className={rail.frame}>{children}</div>
    </SidebarContext>
  );
}
