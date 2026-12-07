"use client";

import { useId } from "react";
import type { FieldDef } from "@cmp/shared/fields";
import type { LocalizedPhoto, LocalizedText } from "@cmp/shared/localized";
import type { Locale } from "@/i18n/config";
import { errorClass, helpClass, inputClass, labelClass } from "../controls";
import { ImageInput } from "./image-input";
import { ImagesInput } from "./images-input";
import { LocalizedInput } from "./localized-input";

type FieldInputProps = { field: FieldDef; value: unknown; active: Locale; error?: string };

/** Label, control, help text and error for one field definition. */
export function FieldInput({ field, value, active, error }: FieldInputProps) {
  const id = useId();
  if (field.kind === "boolean") return <CheckboxField id={id} field={field} value={value} />;
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {field.label}
        {field.required && <span className="text-danger"> *</span>}
        {field.kind === "localized" && <span className="ml-2 text-xs font-medium text-ink-400 uppercase">{active}</span>}
      </label>
      <Control id={id} field={field} value={value} active={active} invalid={Boolean(error)} />
      {field.help && <p className={helpClass}>{field.help}</p>}
      {error && <p className={errorClass}>{error}</p>}
    </div>
  );
}

type ControlProps = { id: string; field: FieldDef; value: unknown; active: Locale; invalid: boolean };

function Control({ id, field, value, active, invalid }: ControlProps) {
  const common = { id, name: field.name, "aria-invalid": invalid || undefined, className: inputClass };
  switch (field.kind) {
    case "localized":
      return <LocalizedInput id={id} name={field.name} value={value as LocalizedText} active={active} multiline={field.multiline} rows={field.rows} required={field.required} label={field.label} />;
    case "image":
      return <ImageInput id={id} name={field.name} value={(value as LocalizedPhoto | null) ?? null} active={active} />;
    case "images":
      return <ImagesInput id={id} name={field.name} value={(value as LocalizedPhoto[] | undefined) ?? []} />;
    case "select":
      return (
        <select {...common} defaultValue={String(value ?? "")} required={field.required}>
          {!field.required && <option value="">—</option>}
          {field.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    case "number":
      return <input {...common} type="number" inputMode="numeric" defaultValue={value == null ? "" : String(value)} required={field.required} />;
    default:
      return <input {...common} type={field.kind} defaultValue={String(value ?? "")} required={field.required} />;
  }
}

function CheckboxField({ id, field, value }: { id: string; field: FieldDef; value: unknown }) {
  return (
    <label htmlFor={id} className="flex items-center gap-3 text-sm font-semibold text-ink-800">
      <input id={id} name={field.name} type="checkbox" defaultChecked={Boolean(value)} className="size-4 rounded border-ink-300 accent-brand-600" />
      {field.label}
    </label>
  );
}
