import "server-only";
import { notFound } from "next/navigation";
import { isContentType, resources, type ResourceDef } from "@cmp/shared/resources";
import { listMedia } from "@/cms/admin-store";
import type { PickerItem } from "../media/actions";

/** The resource for a `[type]` URL segment, or a 404. */
export function resourceFor(type: string): ResourceDef {
  if (!isContentType(type)) notFound();
  return resources[type];
}

export async function pickerItems(): Promise<PickerItem[]> {
  return (await listMedia()).map(({ id, url, alt }) => ({ id, url, alt }));
}

/** Public URL of an entry (English version), when its type has pages. */
export function publicUrl(resource: ResourceDef, slug: string): string | undefined {
  return resource.publicPath ? `/en${resource.publicPath(slug)}` : undefined;
}

export function slugPrefix(resource: ResourceDef): string | undefined {
  return resource.publicPath ? `/[language]${resource.publicPath("").replace(/\/$/, "")}` : undefined;
}
