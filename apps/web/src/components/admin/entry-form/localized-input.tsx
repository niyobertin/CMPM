import { locales, type Locale } from "@/i18n/config";
import type { LocalizedText } from "@cmp/shared/localized";
import { inputClass } from "../controls";

type LocalizedInputProps = {
  id: string;
  name: string;
  value?: LocalizedText;
  active: Locale;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  label?: string;
  invalid?: boolean;
};

/**
 * One input per language; only the active language is visible but all are submitted.
 * Other languages show the English text as a placeholder (it is what visitors see until translated).
 */
export function LocalizedInput({ id, name, value, active, multiline, rows = 3, required, label, invalid }: LocalizedInputProps) {
  return locales.map((locale) => {
    const props = {
      id: locale === active ? id : undefined,
      name: `${name}.${locale}`,
      defaultValue: value?.[locale] ?? "",
      placeholder: locale === "en" ? "" : value?.en ? `English: ${value.en.slice(0, 120)}` : "",
      required: required && locale === "en",
      lang: locale,
      "aria-label": locale === active ? undefined : `${label ?? name} (${locale})`,
      "data-locale": locale,
      "data-translatable": "",
      "aria-invalid": locale === "en" && invalid ? true : undefined,
      "aria-describedby": locale === "en" && invalid ? `${name}-error` : undefined,
      className: inputClass,
    };
    return (
      <div key={locale} hidden={locale !== active}>
        {multiline ? <textarea rows={rows} {...props} /> : <input type="text" {...props} />}
      </div>
    );
  });
}
