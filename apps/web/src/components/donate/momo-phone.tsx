import { getMomoCountry, momoCountries } from "@cmp/shared/donations/countries";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { fill } from "@/lib/fill";
import { spacing } from "@/lib/spacing";
import { inputStyles } from "@/components/forms/field";
import { FieldError } from "@/components/forms/field-error";

type MomoPhoneProps = {
  t: Dictionary["donation"];
  country: string;
  setCountry: (code: string) => void;
  error?: string;
  /** Why the chosen network can't be used in this country, when it can't. */
  notice?: string;
};

/** Country (flag, name, dial code) and the mobile money number for it: the number is checked against that country's format. */
export function MomoPhone({ t, country, setCountry, error, notice }: MomoPhoneProps) {
  const selected = getMomoCountry(country) ?? momoCountries[0];
  return (
    <div className="space-y-4">
      <label className="block">
        <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{t.country}</span>
        <select name="country" value={selected.code} onChange={(event) => setCountry(event.target.value)} className={inputStyles}>
          {momoCountries.map((item) => (
            <option key={item.code} value={item.code}>{`${item.flag} ${item.name} (+${item.dial})`}</option>
          ))}
        </select>
        {notice && <p role="alert" className="mt-2 text-sm font-medium text-danger">{notice}</p>}
      </label>
      <label className="block">
        <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{t.momoPhone}</span>
        <div className="flex gap-2">
          <span aria-hidden className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-ink-200 bg-ink-50 px-3 text-sm font-semibold text-ink-700">
            <span>{selected.flag}</span> +{selected.dial}
          </span>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder={selected.example} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? "phone-error" : undefined} className={cn(inputStyles, "min-w-0 flex-1")} />
        </div>
        <p className="mt-1 text-xs text-ink-500">{fill(t.phoneExample, { example: selected.example })}</p>
        <FieldError name="phone" message={error ? t.errors.phone : undefined} />
      </label>
    </div>
  );
}
