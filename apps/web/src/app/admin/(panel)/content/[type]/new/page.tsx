import Link from "next/link";
import { requirePermission } from "@/auth/guard";
import { EntryForm } from "@/components/admin/entry-form/entry-form";
import { PageHeader } from "@/components/admin/page-header";
import { saveEntry } from "../../actions";
import { pickerItems, resourceFor, slugPrefix } from "../../shared";

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  return { title: `New ${resourceFor((await params).type).singular}` };
}

export default async function NewEntryPage({ params }: { params: Promise<{ type: string }> }) {
  const resource = resourceFor((await params).type);
  await requirePermission("content:write");
  const media = await pickerItems();

  return (
    <>
      <PageHeader
        eyebrow={<Link href={`/admin/content/${resource.type}`} className="hover:underline">← {resource.label}</Link>}
        title={`New ${resource.singular}`}
        description="Write it in English first; add French, Swahili and Kinyarwanda from the language tabs."
      />
      <EntryForm fields={resource.fields} initial={null} media={media} action={saveEntry.bind(null, resource.type, null)} slugPrefix={slugPrefix(resource)} />
    </>
  );
}
