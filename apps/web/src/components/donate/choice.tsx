import { cn } from "@/lib/cn";

type ChoiceProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
  hint?: string;
  /** Tooltip, for options shown without words (logos). */
  title?: string;
  className?: string;
  /** Show the native radio control in addition to the selectable card styling. */
  radio?: boolean;
  /** Remove the outer border and background. */
  borderless?: boolean;
};

/** A radio button styled as a selectable card or chip. */
export function Choice({ name, value, checked, onChange, disabled, children, hint, title, className, radio = false, borderless = false }: ChoiceProps) {
  return (
    <label
      title={title}
      className={cn(
        "relative flex cursor-pointer flex-col justify-center rounded-xl border-2 px-4 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-500",
        radio && "flex-row items-center gap-3",
        checked ? "border-accent-500 bg-accent-50 text-ink-900" : "border-ink-100 bg-white hover:border-brand-300",
        disabled && "cursor-not-allowed opacity-50 hover:border-ink-100",
        borderless && "border-0 bg-transparent",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(value)}
        className={radio ? "size-4 shrink-0 accent-brand-600" : "sr-only"}
      />
      <span className="font-semibold">{children}</span>
      {hint && <span className="mt-0.5 text-xs font-normal text-ink-500">{hint}</span>}
    </label>
  );
}
