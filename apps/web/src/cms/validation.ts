import { z } from "zod";
import { locales } from "@/i18n/config";
import type { FieldDef } from "./fields";
import type { LocalizedPhoto, LocalizedText } from "./localized";

// ---------- Reading FormData ----------
// Inputs are named `field`, `field.<locale>`, `field.src`, `field.alt.<locale>`.
// Image lists are sent as JSON in a single hidden input.

function readString(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function readLocalized(form: FormData, name: string): LocalizedText {
  const text = { en: readString(form, `${name}.en`) } as LocalizedText;
  for (const locale of locales) {
    const value = readString(form, `${name}.${locale}`);
    if (locale !== "en" && value) text[locale] = value;
  }
  return text;
}

function readImage(form: FormData, name: string): LocalizedPhoto | null {
  const src = readString(form, `${name}.src`);
  return src ? { src, alt: readLocalized(form, `${name}.alt`) } : null;
}

function readJson(form: FormData, name: string): unknown {
  try {
    return JSON.parse(readString(form, name) || "[]");
  } catch {
    return [];
  }
}

function readField(form: FormData, field: FieldDef): unknown {
  switch (field.kind) {
    case "localized":
      return readLocalized(form, field.name);
    case "image":
      return readImage(form, field.name);
    case "images":
      return readJson(form, field.name);
    case "boolean":
      return form.get(field.name) === "on";
    case "number": {
      const raw = readString(form, field.name);
      return raw === "" ? null : Number(raw);
    }
    default:
      return readString(form, field.name);
  }
}

export function readFields(form: FormData, fields: FieldDef[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((field) => [field.name, readField(form, field)]));
}

// ---------- Schemas ----------

const optionalText = z.string().trim().max(20_000).optional();

export function localizedSchema(required: boolean) {
  const en = required ? z.string().trim().min(1, "English text is required.").max(20_000) : z.string().trim().max(20_000);
  return z.object({ en, fr: optionalText, sw: optionalText, rw: optionalText });
}

const photoSchema = z.object({
  src: z.string().min(1).max(2_000),
  alt: localizedSchema(false),
});

function textSchema(field: FieldDef, base: z.ZodString) {
  return field.required ? base.min(1, `${field.label} is required.`) : base;
}

function fieldSchema(field: FieldDef): z.ZodType {
  switch (field.kind) {
    case "localized":
      return localizedSchema(Boolean(field.required));
    case "image":
      return field.required ? photoSchema.nullable().refine(Boolean, "Choose an image.") : photoSchema.nullable();
    case "images":
      return z.array(photoSchema).max(40);
    case "boolean":
      return z.boolean();
    case "number":
      return field.required ? z.number().finite() : z.number().finite().nullable();
    case "select": {
      const values = field.options.map((option) => option.value);
      return field.required ? z.enum(values) : z.union([z.enum(values), z.literal("")]);
    }
    case "date":
      return field.required
        ? z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${field.label} is required.`)
        : z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")]);
    case "url":
      return field.required ? z.url(`${field.label} must be a full web address.`) : z.union([z.url(), z.literal("")]);
    default:
      return textSchema(field, z.string().trim().max(500));
  }
}

export function dataSchema(fields: FieldDef[]) {
  return z.object(Object.fromEntries(fields.map((field) => [field.name, fieldSchema(field)])));
}

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only.")
  .max(120);

/** "Building hope, together!" → "building-hope-together". */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** First error message per field, for showing next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
}
