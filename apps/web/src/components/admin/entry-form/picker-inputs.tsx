"use client";

import { CalendarDays, Clock } from "lucide-react";
import { useState, type ComponentProps, type MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { inputClass } from "../controls";

/** Opens the browser's own calendar / clock when the box is clicked anywhere, not only on its icon. */
function openPicker(event: MouseEvent<HTMLInputElement>) {
  try {
    event.currentTarget.showPicker?.();
  } catch {
    // Some browsers refuse outside a direct click; the native control still works.
  }
}

type PickerProps = Omit<ComponentProps<"input">, "type"> & { type: "date" | "time" };

function PickerInput({ type, className, ...props }: PickerProps) {
  const Icon = type === "date" ? CalendarDays : Clock;
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" aria-hidden />
      <input type={type} onClick={openPicker} className={cn(inputClass, "cursor-pointer pl-9 [&::-webkit-calendar-picker-indicator]:hidden", className)} {...props} />
    </div>
  );
}

/** A date picker (calendar). Value is "YYYY-MM-DD". */
export function DateInput(props: Omit<ComponentProps<"input">, "type">) {
  return <PickerInput type="date" {...props} />;
}

type TimeRangeInputProps = { id: string; name: string; defaultValue: string; invalid?: boolean; describedBy?: string };

/** Reads "09:00" or "09:00 – 14:00"; anything else (old free text) starts empty. */
function parseRange(value: string): [string, string] {
  const [start = "", end = ""] = value.split("–").map((part) => part.trim());
  const valid = (t: string) => (/^\d{2}:\d{2}$/.test(t) ? t : "");
  return [valid(start), valid(start) ? valid(end) : ""];
}

/** Start and end time pickers; submits one value like "09:00 – 14:00" so the site shows it unchanged. */
export function TimeRangeInput({ id, name, defaultValue, invalid, describedBy }: TimeRangeInputProps) {
  const [initialStart, initialEnd] = parseRange(defaultValue);
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const value = start ? (end ? `${start} – ${end}` : start) : "";
  const aria = { "aria-invalid": invalid || undefined, "aria-describedby": describedBy };

  return (
    <div className="grid gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
      <input type="hidden" name={name} value={value} />
      <PickerInput type="time" id={id} aria-label="Start time" value={start} onChange={(e) => setStart(e.target.value)} {...aria} />
      <span className="hidden text-body text-ink-500 sm:block" aria-hidden>to</span>
      <PickerInput type="time" aria-label="End time (optional)" value={end} min={start || undefined} disabled={!start} onChange={(e) => setEnd(e.target.value)} {...aria} />
    </div>
  );
}
