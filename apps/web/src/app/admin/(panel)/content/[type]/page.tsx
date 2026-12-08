import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { requirePermission } from "@/auth/guard";
import { can } from "@cmp/shared/permissions";
import { listEntries, type AdminEntry } from "@/cms/admin-store";
import { isFullyTranslated, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import type { ResourceDef } from "@cmp/shared/resources";
import { locales } from "@/i18n/config";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { cn } from "@/lib/cn";
import { moveEntryAction, saveEntry, setEntryStatus } from "../actions";
import { pickerItems, publicUrl, resourceFor, slugPrefix } from "../shared";
import type { PickerItem } from "../../media/actions";
import { EntryModalButton } from "@/components/admin/entry-form/entry-modal-button";

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  return { title: resourceFor((await params).type).label };
}

export default async function ContentListPage({ params }: { params: Promise<{ type: string }> }) {
  const resource = resourceFor((await params).type);
  const user = await requirePermission("content:read");
  const canWrite = can(user.role, "content:write");
  const [entries, media] = await Promise.all([listEntries(resource.type), canWrite ? pickerItems() : Promise.resolve([] as PickerItem[])]);

  return (
    <>
      <PageHeader
        title={resource.label}
        description={resource.description}
        actions={
          canWrite && (
            <EntryModalButton
              label={<><Plus className="size-4" aria-hidden /> New {resource.singular}</>}
              title={`New ${resource.singular}`}
              fields={resource.fields}
              initial={null}
              media={media}
              action={saveEntry.bind(null, resource.type, null)}
              slugPrefix={slugPrefix(resource)}
            />
          )
        }
      />
      {entries.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-200 bg-white p-10 text-center text-ink-500">Nothing here yet.</p>
      ) : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
          {entries.map((entry, index) => (
            <EntryRow key={entry.id} entry={entry} resource={resource} canWrite={canWrite} media={media} isFirst={index === 0} isLast={index === entries.length - 1} />
          ))}
        </ul>
      )}
    </>
  );
}

type EntryRowProps = { entry: AdminEntry; resource: ResourceDef; canWrite: boolean; media: PickerItem[]; isFirst: boolean; isLast: boolean };

function EntryRow({ entry, resource, canWrite, media, isFirst, isLast }: EntryRowProps) {
  const title = (entry.data[resource.titleField] as LocalizedText | undefined)?.en || "Untitled";
  const date = resource.dateField ? String(entry.data[resource.dateField] ?? "") : "";
  const editHref = `/admin/content/${resource.type}/${entry.id}`;
  const published = entry.status === "published";

  return (
    <li className="flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap sm:p-4">
      <Thumbnail entry={entry} resource={resource} />
      <div className="min-w-0 flex-1">
        <Link href={editHref} className="block truncate font-semibold text-ink-900 hover:text-brand-700">{title}</Link>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-500">
          <StatusBadge tone={entry.status}>{published ? "Published" : "Draft"}</StatusBadge>
          {date && <span>{formatDate(date, "en")}</span>}
          <TranslationChips entry={entry} resource={resource} />
        </div>
      </div>
      {canWrite && (
        <div className="flex items-center gap-1">
          <form>
            <IconButton label="Move up" disabled={isFirst} formAction={moveEntryAction.bind(null, resource.type, entry.id, "up")} icon={ArrowUp} />
          </form>
          <form>
            <IconButton label="Move down" disabled={isLast} formAction={moveEntryAction.bind(null, resource.type, entry.id, "down")} icon={ArrowDown} />
          </form>
          <form>
            <IconButton
              label={published ? "Unpublish" : "Publish"}
              formAction={setEntryStatus.bind(null, resource.type, entry.id, published ? "draft" : "published")}
              icon={published ? EyeOff : Eye}
            />
          </form>
          <EntryModalButton
            label={<><Pencil className="size-4" aria-hidden /> Edit</>}
            title={`Edit ${resource.singular}: ${title}`}
            variant="ghost"
            fields={resource.fields}
            initial={{ slug: entry.slug, status: entry.status, data: entry.data }}
            media={media}
            action={saveEntry.bind(null, resource.type, entry.id)}
            publicUrl={publicUrl(resource, entry.slug)}
            slugPrefix={slugPrefix(resource)}
          />
        </div>
      )}
    </li>
  );
}

type IconButtonProps = { label: string; icon: typeof Eye; disabled?: boolean; formAction: () => Promise<void> };

function IconButton({ label, icon: Icon, disabled, formAction }: IconButtonProps) {
  return (
    <button formAction={formAction} disabled={disabled} aria-label={label} title={label} className="rounded-lg p-2 text-ink-500 hover:bg-ink-50 hover:text-ink-900 disabled:opacity-30">
      <Icon className="size-4" />
    </button>
  );
}

function Thumbnail({ entry, resource }: { entry: AdminEntry; resource: ResourceDef }) {
  const imageField = resource.fields.find((field) => field.kind === "image");
  const photo = imageField ? (entry.data[imageField.name] as LocalizedPhoto | null) : null;
  return (
    <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-ink-100">
      {photo?.src && <Image src={photo.src} alt="" fill sizes="56px" className="object-cover" />}
    </div>
  );
}

/** EN FR SW RW chips: green when every text field has that language. */
function TranslationChips({ entry, resource }: { entry: AdminEntry; resource: ResourceDef }) {
  const texts = resource.fields.filter((f) => f.kind === "localized").map((f) => entry.data[f.name] as LocalizedText | undefined);
  return (
    <span className="flex gap-1" aria-label="Translations">
      {locales.map((locale) => {
        const done = texts.every((text) => !text?.en || isFullyTranslated(text, [locale]));
        return (
          <span key={locale} title={done ? `${locale.toUpperCase()} complete` : `${locale.toUpperCase()} needs translation`} className={cn("rounded px-1 font-semibold uppercase", done ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-400")}>
            {locale}
          </span>
        );
      })}
    </span>
  );
}
