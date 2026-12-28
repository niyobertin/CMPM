"use client";

import { MoreVertical } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useFloatingList } from "@/components/ui/use-floating-list";

export type RowMenuItem =
  | { label: string; icon?: ReactNode; href: string; danger?: boolean; /** Opens in a new tab (another website). */ external?: boolean }
  | { label: string; icon?: ReactNode; onSelect: () => void; danger?: boolean };

/** Three-dot dropdown for a row's secondary actions. Closes on outside click, Escape or choosing an item. */
export function RowMenu({ items, label, trigger }: { items: RowMenuItem[]; label: string; /** Replaces the three-dot icon, e.g. a "More actions" button. */ trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  useFloatingList(open, box, menu, { align: "end", maxHeight: 420 });

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const itemClass = (danger?: boolean) => cn("flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-body hover:bg-ink-50", danger ? "text-danger" : "text-ink-800");
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={trigger ? undefined : "grid size-7 place-items-center rounded-md text-ink-600 hover:bg-ink-100"}>
        {trigger ?? <MoreVertical className="size-4" aria-hidden />}
      </button>
      {open && (
        <div ref={menu} popover="manual" role="menu" className="fixed z-30 w-56 overflow-y-auto rounded-lg border border-ink-200 bg-white p-1 shadow-lg">
          {items.map((item) =>
            "href" in item && item.external ? (
              <a key={item.label} role="menuitem" href={item.href} target="_blank" rel="noopener noreferrer" className={itemClass(item.danger)}>{item.icon}{item.label}</a>
            ) : "href" in item ? (
              <Link key={item.label} role="menuitem" href={item.href} className={itemClass(item.danger)}>{item.icon}{item.label}</Link>
            ) : (
              <button key={item.label} type="button" role="menuitem" className={itemClass(item.danger)} onClick={() => { setOpen(false); item.onSelect(); }}>{item.icon}{item.label}</button>
            ),
          )}
        </div>
      )}
    </div>
  );
}
