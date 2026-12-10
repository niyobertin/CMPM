import { locales, type Locale } from "@/i18n/config";
import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import { inputClass } from "../controls";
import { RichTextEditor } from "./rich-text-editor";

type LocalizedInputProps = {
  id: string;
  name: string;
  value?: LocalizedText;
  active: Locale;
  multiline?: boolean;
  rich?: boolean;
  rows?: number;
  required?: boolean;
  label?: string;
  invalid?: boolean;
};

/**
 * One input per language. Only the language being written in is visible; the others stay in
 * the form (hidden) so existing translations are kept when the entry is saved.
 */
export function LocalizedInput({ id, name, value, active, multiline, rich, rows = 3, required, label, invalid }: LocalizedInputProps) {
  const fallback = primaryText(value);
  return locales.map((locale) => {
    const isActive = locale === active;
    const describedBy = isActive && invalid ? `${name}-error` : undefined;
    const props = {
      id: isActive ? id : undefined,
      name: `${name}.${locale}`,
      defaultValue: value?.[locale] ?? "",
      placeholder: !value?.[locale] && fallback && !rich ? fallback.slice(0, 120) : "",
      required: required && isActive,
      lang: locale,
      "aria-label": isActive ? undefined : `${label ?? name} (${locale})`,
      "data-locale": locale,
      "aria-invalid": isActive && invalid ? true : undefined,
      "aria-describedby": describedBy,
      className: inputClass,
    };
    return (
      <div key={locale} hidden={!isActive}>
        {rich ? (
          <RichTextEditor id={props.id} name={props.name} defaultValue={props.defaultValue} lang={locale} label={props["aria-label"]} invalid={isActive && invalid} describedBy={describedBy} />
        ) : multiline ? (
          <textarea rows={rows} {...props} />
        ) : (
          <input type="text" {...props} />
        )}
      </div>
    );
  });
}
