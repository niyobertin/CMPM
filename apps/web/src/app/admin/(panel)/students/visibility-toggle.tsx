"use client";

import { useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import { setStudentPublicAction } from "./actions";

type Props = { id: string; code: string; published: boolean; canWrite: boolean; /** Smaller switch for table rows. */ compact?: boolean };

/** On/off switch for showing a child on the public site, with a dot and word that say the current state. */
export function VisibilityToggle({ id, code, published, canWrite, compact }: Props) {
  const [on, setOn] = useState(published);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const flip = () => {
    const next = !on;
    setError("");
    setOn(next);
    start(async () => {
      const result = await setStudentPublicAction(id, code, next);
      if (!result.ok) {
        setOn(!next);
        setError(result.message ?? "Could not change that.");
      }
    });
  };
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${on ? "Hide" : "Show"} on the public website`}
        disabled={!canWrite || pending}
        onClick={flip}
        className="flex items-center gap-2 rounded-full focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-60"
      >
        <span className={cn("relative rounded-full transition-colors", compact ? "h-4 w-7" : "h-6 w-11", on ? "bg-success" : "bg-ink-300")}>
          <span className={cn("absolute top-0.5 left-0.5 rounded-full bg-white shadow transition-transform", compact ? "size-3" : "size-5", on && (compact ? "translate-x-3" : "translate-x-5"))} />
        </span>
        <span className={cn("flex items-center gap-1.5 text-caption font-semibold whitespace-nowrap", on ? "text-success" : "text-ink-500")}>
          {!compact && <span aria-hidden className={cn("size-2 rounded-full", on ? "bg-success" : "bg-ink-400")} />}
          {on ? "Public" : "Hidden"}
        </span>
      </button>
      {error && <p role="alert" className="max-w-56 text-caption text-danger">{error}</p>}
    </div>
  );
}
