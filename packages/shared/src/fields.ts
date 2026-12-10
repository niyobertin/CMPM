/** Field definitions drive the admin form, its validation and how values are read from FormData. */

type FieldBase = {
  name: string;
  label: string;
  required?: boolean;
  help?: string;
};

export type Option = { value: string; label: string };

export type FieldDef =
  | (FieldBase & { kind: "text" | "date" | "url" | "email" | "phone" })
  | (FieldBase & { kind: "number" })
  /** Start and optional end time, saved as "09:00" or "09:00 – 14:00". */
  | (FieldBase & { kind: "timeRange" })
  | (FieldBase & { kind: "localized"; multiline?: boolean; rows?: number; /** Formatted text (headings, lists, links) saved as HTML. */ rich?: boolean })
  | (FieldBase & { kind: "select"; options: readonly Option[] })
  | (FieldBase & { kind: "boolean" })
  | (FieldBase & { kind: "image" })
  | (FieldBase & { kind: "images" });

export type FieldKind = FieldDef["kind"];

export const focusOptions: readonly Option[] = [
  { value: "shelter", label: "Shelter" },
  { value: "water", label: "Water" },
  { value: "light", label: "Light (solar)" },
  { value: "learning", label: "Learning" },
];

/** Fields whose text differs per language. */
export function isTranslatable(field: FieldDef): boolean {
  return field.kind === "localized" || field.kind === "image" || field.kind === "images";
}
