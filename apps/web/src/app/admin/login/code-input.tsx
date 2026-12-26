"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/cn";

const length = 6;

/**
 * The emailed code as six boxes. One real input lies over them, so typing, pasting,
 * phone autofill and screen readers work as they do for any text field.
 */
export function CodeInput({ label, name }: { label: string; name: string }) {
  const id = useId();
  const [code, setCode] = useState("");
  const active = Math.min(code.length, length - 1);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink-900">{label}</label>
      <div className="group relative">
        <div aria-hidden className="grid grid-cols-6 gap-2">
          {Array.from({ length }, (_, i) => (
            <span key={i} className={cn("grid h-14 place-items-center rounded-lg border border-ink-200 bg-white text-2xl font-bold tabular-nums", i === active && "group-focus-within:border-brand-500 group-focus-within:ring-2 group-focus-within:ring-brand-500")}>
              {code[i]}
            </span>
          ))}
        </div>
        <input
          id={id}
          name={name}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, length))}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
          autoFocus
          className="absolute inset-0 size-full cursor-text opacity-0"
        />
      </div>
    </div>
  );
}
