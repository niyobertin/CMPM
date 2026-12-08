"use client";

import { Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { EditableText, TextGroup } from "@cmp/shared/texts";
import type { ActionState } from "@/app/admin/action-state";
import { locales, localeNames, type Locale } from "@/i18n/config";
import { helpClass, inputClass, labelClass } from "@/components/admin/controls";
import { ModalForm } from "@/components/admin/modal-form";
import { ModalButton } from "@/components/ui/modal-button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";

type Props = {
  group: TextGroup;
  /** Current values per key and language (edited text, else the built-in translation). */
  values: Record<string, Record<Locale, string>>;
  /** Built-in translations: shown under each field, and used again when a field is emptied. */
  defaults: Record<string, Record<Locale, string>>;
  /** The website language: the editor opens on it. */
  startLocale: Locale;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
};

/** Edit one group of page texts, one language at a time; every language is saved together. */
export function TextsModal({ group, values, defaults, startLocale, action }: Props) {
  const [language, setLanguage] = useState<Locale>(startLocale);
  return (
    <ModalButton label={<><Pencil className="size-4" aria-hidden /> Edit</>} title={group.label} description="Each language is separate: changing one does not change the others." size="lg" variant="outline">
      {(close) => (
        <ModalForm action={action} submitLabel="Save texts" onDone={close}>
          {() => (
            <>
              <div className="flex flex-wrap items-center gap-3 rounded-lg bg-ink-50 p-3">
                <label htmlFor={`${group.id}-language`} className="text-body font-semibold text-ink-700">Language</label>
                <div className="w-56">
                  <Select id={`${group.id}-language`} value={language} onChange={(value) => setLanguage(value as Locale)}
                    options={locales.map((l) => ({ value: l, label: l === startLocale ? `${localeNames[l]} (website language)` : localeNames[l] }))} />
                </div>
              </div>
              {group.texts.map((text) =>
                locales.map((l) => {
                  const own = values[text.key]?.[l] === defaults[text.key]?.[l] ? "" : (values[text.key]?.[l] ?? "");
                  return (
                    <div key={`${text.key}-${l}`} hidden={l !== language}>
                      <TextField text={text} locale={l} initial={own} builtIn={defaults[text.key]?.[l] ?? ""} />
                    </div>
                  );
                }),
              )}
            </>
          )}
        </ModalForm>
      )}
    </ModalButton>
  );
}

type TextFieldProps = { text: EditableText; locale: Locale; initial: string; builtIn: string };

/** One text in one language. Empty means "use the built-in text", which is shown underneath. */
function TextField({ text, locale, initial, builtIn }: TextFieldProps) {
  const [value, setValue] = useState(initial);
  const name = `${text.key}|${locale}`;
  const props = { id: name, name, lang: locale, value, placeholder: builtIn, onChange: (e: { target: { value: string } }) => setValue(e.target.value), className: inputClass };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={name} className={cn(labelClass, "mb-0")}>{text.label}</label>
        {value && (
          <button type="button" onClick={() => setValue("")} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-caption font-semibold text-ink-500 hover:bg-ink-50 hover:text-ink-900">
            <RotateCcw className="size-3.5" aria-hidden /> Use built-in text
          </button>
        )}
      </div>
      {text.multiline ? <textarea rows={3} {...props} /> : <input {...props} />}
      <p className={helpClass}>{value ? <>Built-in: <span className="text-ink-600">{builtIn}</span></> : "Showing the built-in text. Type to replace it."}</p>
    </div>
  );
}
