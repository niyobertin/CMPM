import { getLocale } from "@/i18n/dictionaries";
import { breadcrumbData } from "@/lib/structured-data";
import type { Trail } from "@/lib/trail";
import { JsonLd } from "./json-ld";

export async function BreadcrumbJsonLd({ items }: { items: Trail["items"] }) {
  return <JsonLd data={breadcrumbData(items, await getLocale())} />;
}
