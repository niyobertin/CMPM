import type { DonorType } from "@cmp/shared/enums";
import type { Dictionary } from "@/i18n/dictionaries";
import { inputStyles } from "@/components/forms/field";
import { Choice } from "./choice";

type DetailsStepProps = {
  t: Dictionary["donation"];
  donorType: DonorType;
  setDonorType: (type: DonorType) => void;
  errors: Record<string, string>;
};

export function DetailsStep({ t, donorType, setDonorType, errors }: DetailsStepProps) {
  return (
    <div className="space-y-5">
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold text-ink-800">{t.giveAs}</legend>
        <div className="flex gap-3">
          {(["individual", "organization"] as const).map((type) => (
            <Choice key={type} name="donorType" value={type} checked={donorType === type} onChange={() => setDonorType(type)} className="flex-1 text-center">
              {t[type]}
            </Choice>
          ))}
        </div>
      </fieldset>
      {donorType === "organization" && <TextField name="organization" label={t.organizationName} error={errors.organization} autoComplete="organization" />}
      <TextField name="name" label={t.name} error={errors.name} autoComplete="name" />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="email" type="email" label={t.email} error={errors.email} autoComplete="email" />
        <TextField name="phone" type="tel" label={t.phone} error={errors.phone} autoComplete="tel" />
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink-800">{t.message}</span>
        <textarea name="message" rows={3} maxLength={500} className={inputStyles} />
      </label>
      <label className="flex items-center gap-3 text-sm font-medium text-ink-700">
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
      <span className="mb-1.5 block text-sm font-semibold text-ink-800">{label}</span>
      <input name={name} type={type} autoComplete={autoComplete} aria-invalid={Boolean(error) || undefined} className={inputStyles} />
      {error && <span role="alert" className="mt-1 block text-sm font-medium text-danger">{error}</span>}
    </label>
  );
}
