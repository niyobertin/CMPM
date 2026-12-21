import "server-only";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { defaultLocale, isLocale, localeCookie, type Locale } from "@/i18n/config";
import { isContentType, resources, type ResourceDef } from "@cmp/shared/resources";
import type { FieldDef } from "@cmp/shared/fields";
import { listCategories, listMedia } from "@/cms/admin-store";
import type { PickerItem } from "../media/actions";

/** The resource for a `[type]` URL segment, or a 404. */
export function resourceFor(type: string): ResourceDef {
  if (!isContentType(type)) notFound();
  return resources[type];
}

export async function pickerItems(): Promise<PickerItem[]> {
  return (await listMedia()).map(({ id, url, alt, kind, posterUrl }) => ({ id, url, alt, kind, posterUrl }));
}

/** Public URL of an entry (English version), when its type has pages. */
export function publicUrl(resource: ResourceDef, slug: string): string | undefined {
  return resource.publicPath ? `/en${resource.publicPath(slug)}` : undefined;
}

/** The language the person last picked on the public website (English if none): new text is written in it. */
export async function writingLocale(): Promise<Locale> {
  const saved = (await cookies()).get(localeCookie)?.value ?? "";
  return isLocale(saved) ? saved : defaultLocale;
}

export function slugPrefix(resource: ResourceDef): string | undefined {
  return resource.publicPath ? `/[language]${resource.publicPath("").replace(/\/$/, "")}` : undefined;
}

/**
 * The resource's form fields, with options that live in the database filled in: the project form offers the
 * active project categories (the same records as the website's Projects menu). `current` keeps an inactive category
 * selectable on a project that already has it; `all` (list page) offers every category, marking inactive ones.
 */
export async function formFields(resource: ResourceDef, scope: { current?: unknown; all?: boolean } = {}): Promise<FieldDef[]> {
  if (!resource.fields.some((field) => field.kind === "select" && field.optionsFrom)) return resource.fields;
  const categories = await listCategories();
  const options = categories
    .filter((category) => scope.all || category.active || category.slug === scope.current)
    .map((category) => ({ value: category.slug, label: category.active ? category.name.en : `${category.name.en} (inactive)` }));
  return resource.fields.map((field) => (field.kind === "select" && field.optionsFrom === "projectCategories" ? { ...field, options } : field));
}
