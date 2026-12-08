"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import type { TextGroup } from "@cmp/shared/texts";
import type { ActionState } from "@/app/admin/action-state";
import { locales, localeNames, type Locale } from "@/i18n/config";
import { inputClass } from "@/components/admin/controls";
import { FormField } from "@/components/admin/form-field";
import { ModalForm } from "@/components/admin/modal-form";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";

type Props = {
  group: TextGroup;
  /** Current values per key and language (edited text, else the built-in translation). */
  values: Record<string, Record<Locale, string>>;
  /** Built-in translations, shown as placeholders so editors can revert by clearing a field. */
  defaults: Record<string, Record<Locale, string>>;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
};

/** Edit one group of page texts; a language picker switches which translation is shown. */
export function TextsModal({ group, values, defaults, action }: Props) {
  const [language, setLanguage] = useState<Locale>("en");
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit</>} title={group.label} description="Clear a field to go back to the built-in text." size="lg" variant="outline">
      {(close) => (
        <ModalForm action={action} submitLabel="Save texts" onDone={close}>
          {() => (
            <>
              <div className="max-w-56">
                <Select aria-label="Language" value={language} onChange={(value) => setLanguage(value as Locale)} options={locales.map((locale) => ({ value: locale, label: localeNames[locale] }))} />
              </div>
              {group.texts.map((text) => (
                <div key={text.key}>
                  {locales.map((locale) => {
                    const name = `${text.key}|${locale}`;
                    const props = { id: name, name, lang: locale, defaultValue: values[text.key]?.[locale] === defaults[text.key]?.[locale] ? "" : values[text.key]?.[locale], placeholder: defaults[text.key]?.[locale], className: inputClass };
                    return (
                      <div key={locale} hidden={locale !== language}>
                        <FormField name={name} label={`${text.label} (${locale.toUpperCase()})`}>
                          {text.multiline ? <textarea rows={3} {...props} /> : <input {...props} />}
                        </FormField>
                      </div>
                    );
                  })}
                </div>
              ))}
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}
