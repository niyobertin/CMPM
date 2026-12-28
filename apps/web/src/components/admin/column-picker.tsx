"use client";

import { Columns3 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type ColumnPickerProps = { columns: { id: string; label: string }[]; hidden: string[]; onChange: (hidden: string[]) => void };

/** "Columns" dropdown: tick the columns to show, select all or reset. Every column starts shown. */
export function ColumnPicker({ columns, hidden, onChange }: ColumnPickerProps) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);

  const toggle = (id: string) => onChange(hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id]);
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-ink-200 bg-white px-3 text-body font-semibold text-ink-800 hover:bg-ink-50">
        <Columns3 className="size-4" aria-hidden /> Columns{hidden.length > 0 && <span className="text-caption text-ink-500">({columns.length - hidden.length}/{columns.length})</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-1 w-60 rounded-lg border border-ink-200 bg-white p-2 shadow-lg">
          <div className="mb-1 flex justify-between px-1 text-caption font-semibold">
            <button type="button" onClick={() => onChange([])} className="text-brand-700 hover:underline">Select all</button>
            <button type="button" onClick={() => onChange([])} className="text-ink-600 hover:underline">Reset</button>
          </div>
          <ul className="max-h-72 overflow-y-auto">
            {columns.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-body hover:bg-ink-50">
                  <input type="checkbox" checked={!hidden.includes(c.id)} onChange={() => toggle(c.id)} className="size-4 accent-brand-600" /> {c.label}
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
