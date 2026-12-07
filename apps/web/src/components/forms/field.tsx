export const inputStyles =
  "w-full rounded-lg border border-ink-200 bg-white px-4 py-3 text-base text-ink-900 placeholder:text-ink-400 " +
  "transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 focus:outline-none";

type FieldProps = React.ComponentProps<"input"> & { label: string; name: string };

/** Labelled text input. */
export function Field({ label, ...inputProps }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-ink-800">{label}</span>
      <input className={inputStyles} {...inputProps} />
    </label>
  );
}
