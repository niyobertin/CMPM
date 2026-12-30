import { legalDocuments } from "@/content/legal";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { LegalPage } from "@/components/sections/legal-page";

const doc = legalDocuments.terms;

export async function generateMetadata() {
  return pageMetadata({ path: "/terms", title: doc.title, description: doc.intro });
}

export default async function Page() {
  return <LegalPage t={await getDictionary()} doc={doc} />;
}
