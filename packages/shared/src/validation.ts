import { z } from "zod";
import { locales } from "./locales";
import type { FieldDef } from "./fields";
import type { LocalizedPhoto, LocalizedText } from "./localized";
import { imageUpload } from "./uploads";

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
    case "url":
      return withScheme(readString(form, field.name));
    case "number": {
      const raw = readString(form, field.name);
      return raw === "" ? null : Number(raw);
    }
    default:
      return readString(form, field.name);
  }
}

/** "rwandawater.org" becomes "https://rwandawater.org"; full addresses are kept as typed. */
export function withScheme(url: string): string {
  return url && !/^[a-z][a-z0-9+.-]*:/i.test(url) ? `https://${url}` : url;
}

export function readFields(form: FormData, fields: FieldDef[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((field) => [field.name, readField(form, field)]));
}

// ---------- Schemas ----------

const optionalText = z.string().trim().max(20_000).optional();

/** Text in any of the four languages; when required, at least one must be filled. */
export function localizedSchema(required: boolean, label = "This field") {
  const schema = z.object({ en: z.string().trim().max(20_000), fr: optionalText, sw: optionalText, rw: optionalText });
  return required ? schema.refine((text) => Object.values(text).some((v) => v?.trim()), `${label} is required.`) : schema;
}

const photoSchema = z.object({
  src: z.string().min(1).max(2_000),
  alt: localizedSchema(false),
});

/** A phone number as people write it: optional +, then 7–15 digits with spaces, dashes or brackets. */
const PHONE = /^\+?(?:[\s()-]*\d){7,15}[\s()-]*$/;

const TIME_RANGE = /^([01]\d|2[0-3]):[0-5]\d( – ([01]\d|2[0-3]):[0-5]\d)?$/;

/** "09:00" or "09:00 – 14:00"; the end, when given, must be after the start. */
function timeRangeSchema(field: FieldDef) {
  const range = z
    .string()
    .regex(TIME_RANGE, `${field.label}: choose a start time.`)
    .refine((v) => !v.includes(" – ") || v.split(" – ")[1] > v.split(" – ")[0], `${field.label}: the end must be after the start.`);
  return field.required ? range : z.union([range, z.literal("")]);
}

function textSchema(field: FieldDef, base: z.ZodString) {
  return field.required ? base.min(1, `${field.label} is required.`) : base;
}

function fieldSchema(field: FieldDef): z.ZodType {
  switch (field.kind) {
    case "localized":
      return localizedSchema(Boolean(field.required), field.label);
    case "image":
      return field.required ? photoSchema.nullable().refine(Boolean, "Choose an image.") : photoSchema.nullable();
    case "images":
      return z.array(photoSchema).max(imageUpload.maxGalleryPhotos);
    case "video":
      return z.union([z.url(`${field.label} must be a full web address.`).max(2_000), z.literal("")]).optional();
    case "boolean":
      return z.boolean();
    case "number":
      // Number fields are amounts (a campaign goal): never zero or negative.
      return field.required ? z.number().finite().positive(`${field.label} must be more than 0.`) : z.number().finite().positive(`${field.label} must be more than 0.`).nullable();
    case "select": {
      // Options that live in the database are checked by the API, which knows the current list.
      if (field.optionsFrom) return field.required ? z.string().trim().min(1, `${field.label} is required.`).max(120) : z.string().trim().max(120);
      const values = field.options.map((option) => option.value);
      return field.required ? z.enum(values) : z.union([z.enum(values), z.literal("")]);
    }
    case "date":
      return field.required
        ? z.string().regex(/^\d{4}-\d{2}-\d{2}$/, `${field.label} is required.`)
        : z.union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")]);
    case "timeRange":
      return timeRangeSchema(field);
    case "email": {
      const email = z.email(`${field.label}: enter a valid email address.`);
      return field.required ? email : z.union([email, z.literal("")]);
    }
    case "phone": {
      const phone = z.string().regex(PHONE, `${field.label}: enter a phone number with digits only, e.g. +250 788 123 456.`);
      return field.required ? phone : z.union([phone, z.literal("")]);
    }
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
