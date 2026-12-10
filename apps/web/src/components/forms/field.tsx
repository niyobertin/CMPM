import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";
import { FieldError } from "./field-error";

export const inputStyles =
  "w-full rounded-lg border border-ink-200 bg-white px-4 py-3 text-base text-ink-900 placeholder:text-ink-400 " +
  "transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none " +
  "aria-invalid:border-danger aria-invalid:focus:ring-danger/20";

type FieldProps = React.ComponentProps<"input"> & { label: string; name: string; error?: string };

/** Labelled text input with its inline error. */
export function Field({ label, error, name, ...inputProps }: FieldProps) {
  return (
    <div className={cn("flex flex-col", spacing.formFieldGap)}>
      <label htmlFor={name} className="text-sm font-semibold text-ink-800">{label}</label>
      <input
        id={name}
        name={name}
        className={inputStyles}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        {...inputProps}
      />
      <FieldError name={name} message={error} />
    </div>
  );
}
