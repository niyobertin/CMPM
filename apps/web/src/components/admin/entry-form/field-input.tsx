"use client";

import { useId } from "react";
import type { FieldDef } from "@cmp/shared/fields";
import type { LocalizedPhoto, LocalizedText } from "@cmp/shared/localized";
import type { Locale } from "@/i18n/config";
import { FieldError } from "@/components/forms/field-error";
import { helpClass, inputClass, labelClass } from "../controls";
import { Select } from "@/components/ui/select";
import { ImageInput } from "./image-input";
import { VideoInput } from "./video-input";
import { ImagesInput } from "./images-input";
import { VideoInput } from "./video-input";
import { LocalizedInput } from "./localized-input";
import { DateInput, TimeRangeInput } from "./picker-inputs";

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
      </label>
      <Control id={id} field={field} value={value} active={active} invalid={Boolean(error)} />
      {field.help && <p className={helpClass}>{field.help}</p>}
      <FieldError name={field.name} message={error} />
    </div>
  );
}

type ControlProps = { id: string; field: FieldDef; value: unknown; active: Locale; invalid: boolean };

function Control({ id, field, value, active, invalid }: ControlProps) {
  const common = { id, name: field.name, "aria-invalid": invalid || undefined, className: inputClass };
  switch (field.kind) {
    case "localized":
      return <LocalizedInput id={id} name={field.name} value={value as LocalizedText} active={active} multiline={field.multiline} rich={field.rich} rows={field.rows} required={field.required} label={field.label} invalid={invalid} />;
    case "image":
      return <ImageInput id={id} name={field.name} value={(value as LocalizedPhoto | null) ?? null} active={active} />;
    case "video":
      return <VideoInput id={id} name={field.name} value={String(value ?? "")} />;
    case "images":
      return <ImagesInput id={id} name={field.name} value={(value as LocalizedPhoto[] | undefined) ?? []} />;
    case "select":
      return (
        <Select
          id={id}
          name={field.name}
          invalid={invalid}
          defaultValue={String(value ?? (field.optionsFrom ? "" : field.options[0]?.value) ?? "")}
          options={[...(field.required && !field.optionsFrom ? [] : [{ value: "", label: field.optionsFrom ? "Choose a category…" : "—" }]), ...field.options]}
        />
      );
    case "date":
      return <DateInput id={id} name={field.name} aria-invalid={invalid || undefined} defaultValue={String(value ?? "")} required={field.required} />;
    case "timeRange":
      return <TimeRangeInput id={id} name={field.name} defaultValue={String(value ?? "")} invalid={invalid} describedBy={invalid ? `${field.name}-error` : undefined} />;
    case "email":
      return <input {...common} type="email" inputMode="email" autoComplete="off" defaultValue={String(value ?? "")} required={field.required} />;
    case "phone":
      return <input {...common} type="tel" inputMode="tel" autoComplete="off" defaultValue={String(value ?? "")} required={field.required} />;
    case "number":
      return <input {...common} type="number" inputMode="numeric" min={1} defaultValue={value == null ? "" : String(value)} required={field.required} />;
    default:
      return <input {...common} type={field.kind} defaultValue={String(value ?? "")} required={field.required} />;
  }
}

function CheckboxField({ id, field, value }: { id: string; field: FieldDef; value: unknown }) {
  return (
    <label htmlFor={id} className="flex items-center gap-3 text-body font-semibold text-ink-800">
      <input id={id} name={field.name} type="checkbox" defaultChecked={Boolean(value)} className="size-4 rounded border-ink-300 accent-brand-600" />
      {field.label}
    </label>
  );
}
