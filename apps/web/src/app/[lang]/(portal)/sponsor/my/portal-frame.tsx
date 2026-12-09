"use client";

import { Menu } from "lucide-react";
import { createContext, use } from "react";
import { cn } from "@/lib/cn";
import { rail } from "@/components/ui/rail";
import { useRail } from "@/components/ui/use-rail";

const RailContext = createContext<ReturnType<typeof useRail> | null>(null);

type PortalFrameProps = { sidebar: React.ReactNode; children: React.ReactNode };

/** The sponsor app frame: icon rail or wide sidebar beside the page, like the staff dashboard. */
export function PortalFrame({ sidebar, children }: PortalFrameProps) {
  const state = useRail();
  return (
    <RailContext value={state}>
      <div {...state.frameProps} className={rail.frame}>
        {state.drawerOpen && <div className="fixed inset-0 z-30 bg-ink-950/40 lg:hidden" onClick={state.closeDrawer} aria-hidden />}
        <aside className={cn(rail.aside, "bg-ink-900")} onClick={state.closeOnLink}>{sidebar}</aside>
        {children}
      </div>
    </RailContext>
  );
}

/** Folds the sidebar into icons on desktop; opens it wide on phones. */
export function PortalMenuButton({ label }: { label: string }) {
  const state = use(RailContext);
  return (
    <button type="button" onClick={state?.toggle} aria-expanded={state?.drawerOpen} className="grid size-10 place-items-center rounded-lg text-ink-700 hover:bg-ink-50">
      <Menu className="size-6" aria-hidden /><span className="sr-only">{label}</span>
    </button>
  );
}
