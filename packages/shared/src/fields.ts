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
  | (FieldBase & { kind: "select"; options: readonly Option[]; /** Options come from the database (filled in by the dashboard pages); `options` is then empty. */ optionsFrom?: "projectCategories" })
  | (FieldBase & { kind: "boolean" })
  | (FieldBase & { kind: "image" })
  | (FieldBase & { kind: "images" })
  /** One video: an uploaded mp4/webm file or a YouTube/Vimeo link, saved as a web address. */
  | (FieldBase & { kind: "video" });

export type FieldKind = FieldDef["kind"];

export const focusOptions: readonly Option[] = [
  { value: "shelter", label: "Shelter" },
  { value: "water", label: "Water" },
  { value: "light", label: "Light (solar)" },
  { value: "learning", label: "Learning" },
];

/** Which visitors a project is shown to. "both" appears in the Rwanda and the International experience. */
export const audiences = ["both", "rwanda", "international"] as const;
export type Audience = (typeof audiences)[number];

export const audienceOptions: readonly Option[] = [
  { value: "both", label: "Both (Rwanda and International)" },
  { value: "rwanda", label: "Rwanda only" },
  { value: "international", label: "International only" },
];

export const isAudience = (value: unknown): value is Audience => typeof value === "string" && (audiences as readonly string[]).includes(value);

/** True when a project with this audience belongs in the given region's experience. Unset means both. */
export const visibleInRegion = (audience: unknown, region: "rwanda" | "international"): boolean => !isAudience(audience) || audience === "both" || audience === region;

/** Fields whose text differs per language. */
export function isTranslatable(field: FieldDef): boolean {
  return field.kind === "localized" || field.kind === "image" || field.kind === "images";
}
