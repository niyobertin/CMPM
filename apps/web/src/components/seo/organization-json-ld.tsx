import { getSettings } from "@/cms/store";
import { getDictionary } from "@/i18n/dictionaries";
import { organizationData } from "@/lib/structured-data";
import { JsonLd } from "./json-ld";

export async function OrganizationJsonLd() {
  const [t, contact, social] = await Promise.all([getDictionary(), getSettings("contact"), getSettings("social")]);
  return <JsonLd data={organizationData({ description: t.seo.home.description, contact, social })} />;
}
