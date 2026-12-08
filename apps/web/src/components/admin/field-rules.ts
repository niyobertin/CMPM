import type { FieldDef } from "@cmp/shared/fields";
import { rules, type Rules } from "@/components/forms/inline-validation";

/** Input name that carries the field's main value (English text for translated fields). */
export function inputNameFor(field: FieldDef): string {
  if (field.kind === "localized") return `${field.name}.en`;
  if (field.kind === "image") return `${field.name}.src`;
  return field.name;
}

function ruleFor(field: FieldDef) {
  const required = field.required ? rules.required(`${field.label} is required${field.kind === "localized" ? " (in English)" : ""}.`) : null;
  switch (field.kind) {
    case "url":
      return (value: string, form: FormData) => required?.(value, form) ?? (value && !/^https?:\/\/\S+\.\S+/.test(value) ? "Enter a full web address starting with https://" : null);
    case "number":
      return (value: string, form: FormData) => required?.(value, form) ?? (value && !Number.isFinite(Number(value)) ? "Numbers only." : null);
    case "image":
      return field.required ? rules.required("Choose an image.") : null;
    default:
      return required;
  }
}

/** Inline validation rules generated from field definitions (the API applies the same rules). */
export function rulesFromFields(fields: FieldDef[]): Rules {
  const entries = fields.map((field) => [inputNameFor(field), ruleFor(field)] as const).filter(([, rule]) => rule !== null);
  return Object.fromEntries(entries) as Rules;
}

/** Inline error for a field, whichever input it came from. */
export function errorFor(field: FieldDef, errors: Record<string, string>): string | undefined {
  return errors[inputNameFor(field)] ?? errors[field.name];
}
