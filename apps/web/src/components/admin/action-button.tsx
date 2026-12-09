"use client";

import { Loader2 } from "lucide-react";
import { useTransition } from "react";
import { cn } from "@/lib/cn";
import { buttonStyles, type ButtonVariant } from "@/components/ui/button";
import { runWithToast } from "@/components/ui/run-with-toast";

type ActionButtonProps = {
  /** A server action with its arguments already bound. */
  action: () => Promise<unknown>;
  /** The toast shown when it worked, e.g. "Marked as read". */
  success: string;
  children: React.ReactNode;
  variant?: ButtonVariant;
  /** Spoken and tooltip label, for icon-only buttons. */
  label?: string;
  /** "icon" for the small square buttons in list rows. */
  look?: "button" | "icon";
  disabled?: boolean;
  className?: string;
};

const iconLook = "grid place-items-center rounded-lg p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900 disabled:opacity-30";

/** A one-click action (mark read, publish, move…): spinner while it runs, then a toast saying it worked or failed. */
export function ActionButton({ action, success, children, variant = "ghost", label, look = "button", disabled, className }: ActionButtonProps) {
  const [pending, startTransition] = useTransition();
  const run = () => startTransition(() => runWithToast(action, success));
  return (
    <button type="button" onClick={run} disabled={disabled || pending} aria-busy={pending} aria-label={label} title={label}
      className={look === "icon" ? cn(iconLook, className) : buttonStyles({ variant, size: "sm", className })}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : children}
    </button>
  );
}
