import { ChartNoAxesColumn, Trash2 } from "lucide-react";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";
import { notFound } from "next/navigation";
import { requirePermission } from "@/auth/guard";
import { can } from "@cmp/shared/permissions";
import { getEntry } from "@/cms/admin-store";
import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { EntryForm } from "@/components/admin/entry-form/entry-form";
import { PageHeader } from "@/components/admin/page-header";
import { deleteEntryAction, saveEntry } from "../../actions";
import { formFields, pickerItems, publicUrl, resourceFor, slugPrefix, writingLocale } from "../../shared";

type Props = { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ created?: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: `Edit ${resourceFor((await params).type).singular}` };
}

export default async function EditEntryPage({ params, searchParams }: Props) {
  const { type, id } = await params;
  const resource = resourceFor(type);
  const user = await requirePermission("content:read");
  const [entry, media, { created }, locale] = await Promise.all([getEntry(resource.type, id), pickerItems(), searchParams, writingLocale()]);
  if (!entry) notFound();
  const fields = await formFields(resource, { current: entry.data.category });

  const canWrite = can(user.role, "content:write");
  const title = primaryText(entry.data[resource.titleField] as LocalizedText | undefined) || "Untitled";

  return (
    <>
      <PageHeader
        title={title}
        description={created ? `The ${resource.singular} was created. Add translations or publish it when it's ready.` : `Last saved ${new Date(entry.updatedAt).toLocaleString("en-GB", { timeZone: "Africa/Kigali" })} (Kigali time)`}
        actions={
          <div className="flex flex-wrap gap-2">
            {resource.type === "campaigns" && can(user.role, "donations:read") && (
              <Link href={`/admin/content/campaigns/${entry.slug}/status`} className={buttonStyles({ variant: "outline", size: "sm" })}>
                <ChartNoAxesColumn className="size-4" aria-hidden /> Status
              </Link>
            )}
            {canWrite && (
            <form>
              <ConfirmButton message={`Delete this ${resource.singular}? This cannot be undone.`} formAction={deleteEntryAction.bind(null, resource.type, entry.id)} className="text-danger">
                <Trash2 className="size-4" aria-hidden /> Delete
              </ConfirmButton>
            </form>
            )}
          </div>
        }
      />
      <EntryForm
        fields={fields}
        initial={{ slug: entry.slug, status: entry.status, data: entry.data }}
        media={media}
        action={saveEntry.bind(null, resource.type, entry.id)}
        publicUrl={publicUrl(resource, entry.slug)}
        slugPrefix={slugPrefix(resource)}
        readOnly={!canWrite}
        locale={locale}
      />
    </>
  );
}
