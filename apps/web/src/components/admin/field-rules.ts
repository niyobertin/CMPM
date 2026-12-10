import type { FieldDef } from "@cmp/shared/fields";
import type { Locale } from "@cmp/shared/locales";
import { rules, type Rules } from "@/components/forms/inline-validation";

/** Input name that carries the field's main value (the text in the language being written in). */
export function inputNameFor(field: FieldDef, locale: Locale = "en"): string {
  if (field.kind === "localized") return `${field.name}.${locale}`;
  if (field.kind === "image") return `${field.name}.src`;
  return field.name;
}

function ruleFor(field: FieldDef) {
  const required = field.required ? rules.required(`${field.label} is required.`) : null;
  switch (field.kind) {
    case "url":
      return (value: string, form: FormData) => required?.(value, form) ?? (value && !/^(https?:\/\/)?[^\s/.]+\.\S+$/.test(value) ? "Enter a web address, e.g. rwandawater.org" : null);
    case "email":
      return (value: string, form: FormData) => required?.(value, form) ?? (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "Enter a valid email address." : null);
    case "phone":
      return (value: string, form: FormData) => required?.(value, form) ?? (value && !/^\+?(?:[\s()-]*\d){7,15}[\s()-]*$/.test(value) ? "Enter a phone number, e.g. +250 788 123 456." : null);
    case "number":
      return (value: string, form: FormData) => required?.(value, form) ?? (value && !Number.isFinite(Number(value)) ? "Numbers only." : value && Number(value) <= 0 ? `${field.label} must be more than 0.` : null);
    case "image":
      return field.required ? rules.required("Choose an image.") : null;
    default:
      return required;
  }
}

/** Inline validation rules generated from field definitions (the API applies the same rules). */
export function rulesFromFields(fields: FieldDef[], locale: Locale = "en"): Rules {
  const entries = fields.map((field) => [inputNameFor(field, locale), ruleFor(field)] as const).filter(([, rule]) => rule !== null);
  return Object.fromEntries(entries) as Rules;
}

/** Inline error for a field, whichever input it came from. */
export function errorFor(field: FieldDef, errors: Record<string, string>, locale: Locale = "en"): string | undefined {
  return errors[inputNameFor(field, locale)] ?? errors[field.name];
}
