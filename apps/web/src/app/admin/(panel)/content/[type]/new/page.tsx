import { requirePermission } from "@/auth/guard";
import { EntryForm } from "@/components/admin/entry-form/entry-form";
import { PageHeader } from "@/components/admin/page-header";
import { saveEntry } from "../../actions";
import { formFields, pickerItems, resourceFor, slugPrefix, writingLocale } from "../../shared";

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  return { title: `New ${resourceFor((await params).type).singular}` };
}

export default async function NewEntryPage({ params }: { params: Promise<{ type: string }> }) {
  const resource = resourceFor((await params).type);
  await requirePermission("content:write");
  const [media, locale, fields] = await Promise.all([pickerItems(), writingLocale(), formFields(resource)]);

  return (
    <>
      <PageHeader
        title={`New ${resource.singular}`}
      />
      <EntryForm fields={fields} initial={null} media={media} action={saveEntry.bind(null, resource.type, null)} slugPrefix={slugPrefix(resource)} locale={locale} />
    </>
  );
}
