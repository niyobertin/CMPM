"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { inputStyles } from "./field";
import { FieldError } from "./field-error";

type PasswordFieldProps = {
  label: string;
  name?: string;
  autoComplete: "current-password" | "new-password";
  error?: string;
  /** Shown under the field when there is no error, e.g. "At least 10 characters." */
  hint?: string;
  /** Screen-reader labels for the eye button, in the page's language. */
  showLabel: string;
  hideLabel: string;
  /** Sits under the field on the right, e.g. a "Forgot your password?" link. */
  action?: React.ReactNode;
};

/** Password input with an eye button that shows or hides what was typed. */
export function PasswordField({ label, name = "password", autoComplete, error, hint, showLabel, hideLabel, action }: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-ink-800">{label}</label>
      <div className="relative">
        <input
          id={name}
          name={name}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          className={cn(inputStyles, "pr-12")}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          aria-label={isVisible ? hideLabel : showLabel}
          aria-pressed={isVisible}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-lg text-ink-500 transition-colors hover:text-ink-900 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none"
        >
          <Icon className="size-5" aria-hidden />
        </button>
      </div>
      <FieldError name={name} message={error} />
      {!error && hint && <p className="text-xs text-ink-500">{hint}</p>}
      {action && <div className="flex justify-end">{action}</div>}
    </div>
  );
}
