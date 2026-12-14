import { CreditCard, ShieldCheck, Smartphone } from "lucide-react";
import type { Frequency, PaymentMethod } from "@cmp/shared/enums";
import { methodCapabilities, type Currency } from "@cmp/shared/donations/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";
import { inputStyles } from "@/components/forms/field";
import { FieldError } from "@/components/forms/field-error";
import { Choice } from "./choice";

type PaymentStepProps = {
  t: Dictionary["donation"];
  enabled: PaymentMethod[];
  method: PaymentMethod | null;
  setMethod: (method: PaymentMethod) => void;
  currency: Currency;
  frequency: Frequency;
  /** What the donor's phone shows when mobile money charges the USD gift in RWF. */
  momoNote: string | null;
  errors: Record<string, string>;
};

const icons = { card: CreditCard, mtn_momo: Smartphone, airtel_money: Smartphone };
const allMethods: PaymentMethod[] = ["mtn_momo", "airtel_money", "card"];

export function isMethodUsable(method: PaymentMethod, enabled: PaymentMethod[], currency: Currency, frequency: Frequency): boolean {
  const capability = methodCapabilities[method];
  return enabled.includes(method) && capability.currencies.includes(currency) && capability.frequencies.includes(frequency);
}

export function PaymentStep({ t, enabled, method, setMethod, currency, frequency, momoNote, errors }: PaymentStepProps) {
  const needsPhone = method ? methodCapabilities[method].needsPhone : false;
  return (
    <div className={spacing.formSectionSpace}>
      <fieldset>
        <legend className={cn(spacing.formFieldMargin, "text-sm font-semibold text-ink-800")}>{t.method}</legend>
        <div className={cn("grid", spacing.formGroupGap)}>
          {allMethods.map((option) => {
            // Every method takes the USD gift; mobile money charges the converted RWF amount.
            const selectable = enabled.includes(option) && methodCapabilities[option].currencies.includes(currency) && methodCapabilities[option].frequencies.includes(frequency);
            const Icon = icons[option];
            return (
              <Choice key={option} name="method" value={option} checked={method === option} disabled={!selectable} onChange={() => setMethod(option)}
                hint={!selectable ? (enabled.includes(option) ? t.unavailable : t.errors.unavailable) : t.methodHints[option]}>
                <span className="flex items-center gap-2"><Icon className="size-4" aria-hidden /> {t.methods[option]}</span>
              </Choice>
            );
          })}
        </div>
        {momoNote && <p className="mt-3 rounded-lg bg-ink-50 p-3 text-sm text-ink-700">{momoNote}</p>}
        {errors.method && <p role="alert" className="mt-1 text-sm font-medium text-danger">{t.errors[errors.method as keyof typeof t.errors] ?? t.errors.method}</p>}
      </fieldset>
      {needsPhone && (
        <label className="block">
          <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{t.momoPhone}</span>
          <input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder={t.momoPhoneHint} aria-invalid={Boolean(errors.phone) || undefined} aria-describedby={errors.phone ? "phone-error" : undefined} className={inputStyles} />
          <FieldError name="phone" message={errors.phone ? t.errors.phone : undefined} />
        </label>
      )}
      {frequency === "monthly" && <p className="text-sm text-ink-600">{t.monthlyNote}</p>}
      <p className="flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-sm text-ink-700">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden /> {t.secureNote}
      </p>
    </div>
  );
}
