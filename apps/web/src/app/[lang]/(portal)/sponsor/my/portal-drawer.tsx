"use client";

import { Menu, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

type PortalDrawerProps = { openLabel: string; closeLabel: string; children: React.ReactNode };

/** Phone menu: the sidebar slides in over the page and closes again after a section is picked. */
export function PortalDrawer({ openLabel, closeLabel, children }: PortalDrawerProps) {
  const [open, setOpen] = useState(false);
  const tab = useSearchParams().get("tab");
  const [lastTab, setLastTab] = useState(tab);
  if (tab !== lastTab) {
    setLastTab(tab);
    setOpen(false);
  }
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => void (document.body.style.overflow = "");
  }, [open]);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-expanded={open} className="grid size-10 place-items-center rounded-lg text-ink-700 hover:bg-ink-50 lg:hidden">
        <Menu className="size-6" aria-hidden /><span className="sr-only">{openLabel}</span>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/40" onClick={() => setOpen(false)} aria-hidden />
          <div className="relative flex h-full w-72 max-w-full flex-col overflow-y-auto bg-ink-900 shadow-card-hover">
            <button type="button" onClick={() => setOpen(false)} className="absolute top-5 right-3 z-10 grid size-10 place-items-center rounded-lg text-ink-200 hover:bg-white/10 hover:text-white">
              <X className="size-5" aria-hidden /><span className="sr-only">{closeLabel}</span>
            </button>
            {children}
          </div>
        </div>
      )}
    </>
  );
}
