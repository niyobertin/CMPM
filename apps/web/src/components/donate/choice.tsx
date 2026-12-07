import { cn } from "@/lib/cn";

type ChoiceProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
  children: React.ReactNode;
  hint?: string;
  className?: string;
};

/** A radio button styled as a selectable card or chip. */
export function Choice({ name, value, checked, onChange, disabled, children, hint, className }: ChoiceProps) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer flex-col justify-center rounded-xl border-2 px-4 py-3 transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand-500",
        checked ? "border-brand-600 bg-brand-50 text-brand-800" : "border-ink-100 bg-white hover:border-brand-300",
        disabled && "cursor-not-allowed opacity-50 hover:border-ink-100",
        className,
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={() => onChange(value)} className="sr-only" />
      <span className="font-semibold">{children}</span>
      {hint && <span className="mt-0.5 text-xs font-normal text-ink-500">{hint}</span>}
    </label>
  );
}
