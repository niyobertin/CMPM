"use client";

import { Check, ChevronDown, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { useFloatingList } from "./use-floating-list";

/** `short` replaces the label on the closed trigger (e.g. "RW" for Kinyarwanda); the list still shows `label`. */
export type SelectOption = { value: string; label: string; short?: string; hint?: string; disabled?: boolean };

type SelectProps = {
  name?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-describedby"?: string;
  className?: string;
  /** Drawn inside the box, before the value. */
  icon?: LucideIcon;
  /** Extra classes for the button. */
  triggerClassName?: string;
  /** Extra classes for the open list (e.g. wider than a compact trigger). */
  listClassName?: string;
  /** Visual style: "admin" (dashboard inputs) or "site" (public forms). */
  tone?: "admin" | "site";
};

const triggerTones = {
  admin: "min-h-10 rounded-lg border border-ink-200 bg-white px-3 py-2 text-body",
  site: "min-h-12 rounded-lg border border-ink-200 bg-white px-4 py-3 text-base",
};

/**
 * Accessible custom dropdown (ARIA combobox + listbox) that replaces the browser's native select.
 * Keyboard: Enter/Space/↓ opens, ↑/↓ move, Home/End, typing jumps to a matching option, Esc closes.
 * The value is submitted through a hidden input, which also fires an "input" event for inline validation.
 */
export function Select({ name, options, value, defaultValue, onChange, placeholder = "Select…", id, invalid, disabled, className, triggerClassName, listClassName, icon: Icon, tone = "admin", ...aria }: SelectProps) {
  const [internal, setInternal] = useState(defaultValue ?? "");
  const current = value ?? internal;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const hidden = useRef<HTMLInputElement>(null);
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  useFloatingList(open, root, list, { matchWidth: true });
  const selected = options.find((option) => option.value === current);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const choose = (option: SelectOption | undefined) => {
    if (!option || option.disabled) return;
    setInternal(option.value);
    onChange?.(option.value);
    setOpen(false);
    queueMicrotask(() => hidden.current?.dispatchEvent(new Event("input", { bubbles: true })));
  };

  const openAt = (index: number) => {
    setActive(Math.max(0, index));
    setOpen(true);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const enabled = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
    const step = (direction: 1 | -1) => enabled[Math.min(Math.max(enabled.indexOf(active) + direction, 0), enabled.length - 1)] ?? active;
    if (!open && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(event.key)) openAt(options.indexOf(selected!) ?? 0);
    else if (event.key === "ArrowDown") setActive(step(1));
    else if (event.key === "ArrowUp") setActive(step(-1));
    else if (event.key === "Home") setActive(enabled[0] ?? 0);
    else if (event.key === "End") setActive(enabled.at(-1) ?? 0);
    else if ((event.key === "Enter" || event.key === " ") && open) choose(options[active]);
    else if (event.key === "Escape" && open) setOpen(false);
    else if (event.key.length === 1) {
      const match = options.findIndex((o) => !o.disabled && o.label.toLowerCase().startsWith(event.key.toLowerCase()));
      if (match >= 0) (open ? setActive : (i: number) => choose(options[i]))(match);
      return;
    } else return;
    event.preventDefault();
  };

  return (
    <div ref={root} className={cn("relative", className)}>
      {name && <input ref={hidden} type="hidden" name={name} value={current} />}
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-label={aria["aria-label"]}
        aria-describedby={aria["aria-describedby"]}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openAt(Math.max(options.indexOf(selected!), 0)))}
        onKeyDown={onKeyDown}
        className={cn(
          "flex w-full items-center justify-between gap-2 text-left text-ink-900 transition-colors focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 focus:outline-none disabled:bg-ink-50 disabled:text-ink-400",
          triggerTones[tone],
          invalid && "border-danger focus:border-danger focus:ring-danger/20",
          triggerClassName,
        )}
      >
        {Icon && <Icon className="size-4 shrink-0 text-ink-400" aria-hidden />}
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-ink-400")}>{selected?.short ?? selected?.label ?? placeholder}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-ink-400 transition-transform over-hero:text-white/80", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <ul ref={list} popover="manual" id={listId} role="listbox" className={cn("fixed z-50 overflow-y-auto rounded-xl border border-ink-100 bg-white p-1 shadow-card-hover", listClassName)}>
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option.value === current}
              aria-disabled={option.disabled || undefined}
              onMouseEnter={() => setActive(index)}
              onMouseDown={(event) => {
                event.preventDefault();
                choose(option);
              }}
              className={cn(
                "flex cursor-pointer items-start gap-2 rounded-lg px-3 py-2 text-sm",
                index === active && "bg-accent-50",
                option.disabled && "cursor-not-allowed opacity-40",
              )}
            >
              <Check className={cn("mt-0.5 size-4 shrink-0 text-accent-700", option.value !== current && "invisible")} aria-hidden />
              <span>
                <span className="block font-medium text-ink-900">{option.label}</span>
                {option.hint && <span className="block text-xs text-ink-500">{option.hint}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
