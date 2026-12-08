"use client";

import { Pencil } from "lucide-react";
import type { LocalizedText } from "@cmp/shared/localized";
import { locales, localeNames } from "@/i18n/config";
import type { ActionState } from "@/app/admin/action-state";
import { inputClass } from "@/components/admin/controls";
import { fieldAria, FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { rules } from "@/components/forms/inline-validation";
import { ModalButton } from "@/components/ui/modal-button";

type Props = { alt: LocalizedText; action: (state: ActionState, form: FormData) => Promise<ActionState> };

/** Edit an image's description (alt text) in all four languages. */
export function AltModal({ alt, action }: Props) {
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Describe</>} title="Image description" description="Read aloud by screen readers. English is required." variant="ghost">
      {(close) => (
        <ModalForm action={action} rules={{ "alt.en": rules.minLength(3, "Describe the photo in English.") }} submitLabel="Save" onDone={close}>
          {(errors) => locales.map((locale) => (
            <FormField key={locale} name={`alt.${locale}`} label={localeNames[locale]} required={locale === "en"} error={errors[`alt.${locale}`]}>
              <input {...fieldAria(`alt.${locale}`, errors[`alt.${locale}`])} lang={locale} defaultValue={alt[locale] ?? ""} className={inputClass} />
            </FormField>
          ))}
        </ModalForm>
      )}
    </ModalButton>
  );
}
