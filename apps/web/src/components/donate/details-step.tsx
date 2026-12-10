import type { DonorType } from "@cmp/shared/enums";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { spacing } from "@/lib/spacing";
import { inputStyles } from "@/components/forms/field";
import { FieldError } from "@/components/forms/field-error";
import { Choice } from "./choice";

type DetailsStepProps = {
  t: Dictionary["donation"];
  donorType: DonorType;
  setDonorType: (type: DonorType) => void;
  errors: Record<string, string>;
};

export function DetailsStep({ t, donorType, setDonorType, errors }: DetailsStepProps) {
  return (
    <div className={spacing.formSectionSpace}>
      <fieldset>
        <legend className={cn(spacing.formFieldMargin, "text-sm font-semibold text-ink-800")}>{t.giveAs}</legend>
        <div className={cn("flex", spacing.formInlineGap)}>
          {(["individual", "organization"] as const).map((type) => (
            <Choice key={type} name="donorType" value={type} checked={donorType === type} onChange={() => setDonorType(type)} className="flex-1 text-center">
              {t[type]}
            </Choice>
          ))}
        </div>
      </fieldset>
      {donorType === "organization" && <TextField name="organization" label={t.organizationName} error={errors.organization} autoComplete="organization" />}
      <TextField name="name" label={t.name} error={errors.name} autoComplete="name" />
      <TextField name="email" type="email" label={t.email} error={errors.email} autoComplete="email" />
      <label className="block">
        <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{t.message}</span>
        <textarea name="message" rows={3} maxLength={500} className={inputStyles} />
      </label>
      <label className={cn("flex items-center text-sm font-medium text-ink-700", spacing.formInlineGap)}>
        <input type="checkbox" name="anonymous" className="size-4 accent-brand-600" />
        {t.anonymous}
      </label>
    </div>
  );
}

type TextFieldProps = { name: string; label: string; error?: string; type?: string; autoComplete?: string };

function TextField({ name, label, error, type = "text", autoComplete }: TextFieldProps) {
  return (
    <label className="block">
      <span className={cn(spacing.formFieldMargin, "block text-sm font-semibold text-ink-800")}>{label}</span>
      <input name={name} type={type} autoComplete={autoComplete} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? `${name}-error` : undefined} className={inputStyles} />
      <FieldError name={name} message={error} />
    </label>
  );
}
