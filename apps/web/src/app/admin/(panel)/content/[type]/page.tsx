import { ArrowDown, ArrowUp, ChartNoAxesColumn, Eye, EyeOff, FilePen, Files, Globe, Languages, Pencil, Plus, Trash2 } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { pageFromParams } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import { EmptyList } from "@/components/admin/empty-list";
import { navIcons } from "@/components/admin/nav-icons";
import Image from "next/image";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";
import { requirePermission } from "@/auth/guard";
import { can } from "@cmp/shared/permissions";
import { listEntries, type AdminEntry } from "@/cms/admin-store";
import { isFullyTranslated, primaryText, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import type { ResourceDef } from "@cmp/shared/resources";
import type { FieldDef } from "@cmp/shared/fields";
import { locales, type Locale } from "@/i18n/config";
import { formatDate } from "@/lib/format";
import { PageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { cn } from "@/lib/cn";
import { deleteEntryAction, moveEntryAction, saveEntry, setEntryStatus } from "../actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { formFields, pickerItems, publicUrl, resourceFor, slugPrefix, writingLocale } from "../shared";
import type { PickerItem } from "../../media/actions";
import { EntryModalButton } from "@/components/admin/entry-form/entry-modal-button";
import { ActionButton } from "@/components/admin/action-button";

export async function generateMetadata({ params }: { params: Promise<{ type: string }> }) {
  return { title: resourceFor((await params).type).label };
}

type PageProps = { params: Promise<{ type: string }>; searchParams: Promise<Record<string, string | undefined>> };

/** The date shown on a row: the entry's own date (event day, story date) when it has one, else when it was created. */
const entryDate = (resource: ResourceDef) => (entry: AdminEntry) => (resource.dateField ? String(entry.data[resource.dateField] ?? "") || entry.createdAt : entry.createdAt);

/** True when every text has the given language (empty texts don't count). */
function translatedInto(entry: AdminEntry, resource: ResourceDef, locale: Locale) {
  return resource.fields.filter((f) => f.kind === "localized").every((f) => {
    const text = entry.data[f.name] as LocalizedText | undefined;
    return !primaryText(text) || isFullyTranslated(text, [locale]);
  });
}

export default async function ContentListPage({ params, searchParams }: PageProps) {
  const resource = resourceFor((await params).type);
  const user = await requirePermission("content:read");
  const canWrite = can(user.role, "content:write");
  const statusLink = resource.type === "campaigns" && can(user.role, "donations:read");
  const [all, media, locale, query, fields] = await Promise.all([listEntries(resource.type), canWrite ? pickerItems() : Promise.resolve([] as PickerItem[]), writingLocale(), searchParams, formFields(resource, { all: true })]);
  const view = await readListView(query, "manual");
  const entries = applyListView(all, view, entryDate(resource));
  const canMove = canWrite && view.sort === "manual" && view.period === "all";
  const { shown, page, pageSize, offset } = pageFromParams(entries, query);

  return (
    <>
      <PageHeader
        title={resource.label}
        actions={
          canWrite && (
            <EntryModalButton
              label={<><Plus className="size-4" aria-hidden /> New {resource.singular}</>}
              title={`New ${resource.singular}`}
              fields={fields}
              initial={null}
              media={media}
              action={saveEntry.bind(null, resource.type, null)}
              slugPrefix={slugPrefix(resource)}
              locale={locale}
            />
          )
        }
      />
      <ContentStats entries={entries} resource={resource} />
      <ListControls params={query} shown={entries.length} total={all.length} manualOrder dateLabel={resource.dateField ? "shown" : "created"} />
      {entries.length === 0 ? (
        <EmptyList icon={navIcons[resource.type]} title={`No ${resource.label.toLowerCase()} yet`} description={`Add the first ${resource.singular.toLowerCase()} and it will show on the website once published.`} filtered={all.length > 0} clearHref={`/admin/content/${resource.type}`} />
      ) : (
        <>
          <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
            {shown.map((entry, index) => (
              <EntryRow key={entry.id} n={offset + index + 1} entry={entry} resource={resource} fields={fields} canWrite={canWrite} canMove={canMove} statusLink={statusLink} media={media} locale={locale} isFirst={offset + index === 0} isLast={offset + index === entries.length - 1} />
            ))}
          </ul>
          <UrlPagination params={query} page={page} pageSize={pageSize} total={entries.length} />
        </>
      )}
    </>
  );
}

function ContentStats({ entries, resource }: { entries: AdminEntry[]; resource: ResourceDef }) {
  const published = entries.filter((e) => e.status === "published").length;
  const missing = entries.filter((e) => locales.some((l) => !translatedInto(e, resource, l))).length;
  return (
    <StatGrid>
      <StatCard icon={Files} label={resource.label} value={entries.length} />
      <StatCard icon={Globe} label="Published" value={published} tone="sky" />
      <StatCard icon={FilePen} label="Drafts" value={entries.length - published} tone="ink" />
      <StatCard icon={Languages} label="Need translation" value={missing} tone={missing ? "accent" : "ink"} />
    </StatGrid>
  );
}

type EntryRowProps = { n: number; entry: AdminEntry; resource: ResourceDef; fields: FieldDef[]; canWrite: boolean; canMove: boolean; statusLink: boolean; media: PickerItem[]; locale: Locale; isFirst: boolean; isLast: boolean };

function EntryRow({ n, entry, resource, fields, canWrite, canMove, statusLink, media, locale, isFirst, isLast }: EntryRowProps) {
  const title = primaryText(entry.data[resource.titleField] as LocalizedText | undefined) || "Untitled";
  const date = resource.dateField ? String(entry.data[resource.dateField] ?? "") : entry.createdAt;
  const editHref = `/admin/content/${resource.type}/${entry.slug}`;
  const statusHref = `${editHref}/status`;
  const published = entry.status === "published";

  return (
    <li className="flex flex-wrap items-center gap-4 p-3 sm:flex-nowrap sm:p-4">
      <span className="w-6 text-center text-caption font-semibold text-ink-400 tabular-nums">{n}</span>
      <Thumbnail entry={entry} resource={resource} />
      <div className="min-w-0 flex-1">
        <Link href={statusLink ? statusHref : editHref} className="block truncate font-semibold text-ink-900 hover:text-brand-700">{title}</Link>
        <div className="mt-1 flex items-center gap-2 overflow-hidden text-caption whitespace-nowrap text-ink-500">
          <StatusBadge tone={entry.status}>{published ? "Published" : "Draft"}</StatusBadge>
          {date && <span>{formatDate(date, "en")}</span>}
          <TranslationChips entry={entry} resource={resource} />
        </div>
      </div>
      {statusLink && <StatusLink href={statusHref} title={title} />}
      {canWrite && (
        <div className="flex items-center gap-1">
          {canMove && (
            <>
              <IconButton label="Move up" disabled={isFirst} action={moveEntryAction.bind(null, resource.type, entry.id, "up")} success={`Moved “${title}” up.`} icon={ArrowUp} />
              <IconButton label="Move down" disabled={isLast} action={moveEntryAction.bind(null, resource.type, entry.id, "down")} success={`Moved “${title}” down.`} icon={ArrowDown} />
            </>
          )}
          <IconButton
            label={published ? "Unpublish" : "Publish"}
            action={setEntryStatus.bind(null, resource.type, entry.id, published ? "draft" : "published")}
            success={published ? `“${title}” is now a hidden draft.` : `“${title}” is live on the website.`}
            icon={published ? EyeOff : Eye}
          />
          <EntryModalButton
            label={<><Pencil className="size-4" aria-hidden /> Edit</>}
            title={`Edit ${resource.singular}: ${title}`}
            ariaLabel={`Edit ${title}`}
            variant="ghost"
            fields={fields}
            initial={{ slug: entry.slug, status: entry.status, data: entry.data }}
            media={media}
            action={saveEntry.bind(null, resource.type, entry.id)}
            publicUrl={publicUrl(resource, entry.slug)}
            slugPrefix={slugPrefix(resource)}
            locale={locale}
          />
          <form>
            <ConfirmButton
              label={`Delete ${title}`}
              message={`Delete the ${resource.singular} “${title}”? This cannot be undone.`}
              successMessage={`“${title}” deleted.`}
              formAction={deleteEntryAction.bind(null, resource.type, entry.id)}
              className="px-2 text-danger hover:bg-danger/10"
            >
              <Trash2 className="size-4" aria-hidden />
            </ConfirmButton>
          </form>
        </div>
      )}
    </li>
  );
}

/** Opens the campaign's status page: money raised, donors and latest gifts. */
function StatusLink({ href, title }: { href: string; title: string }) {
  return (
    <Link href={href} className={buttonStyles({ variant: "ghost", size: "sm" })} aria-label={`Status of ${title}`}>
      <ChartNoAxesColumn className="size-4" aria-hidden /> Status
    </Link>
  );
}

type IconButtonProps = { label: string; icon: typeof Eye; disabled?: boolean; action: () => Promise<void>; success: string };

function IconButton({ label, icon: Icon, disabled, action, success }: IconButtonProps) {
  return (
    <ActionButton look="icon" label={label} disabled={disabled} action={action} success={success}>
      <Icon className="size-4" />
    </ActionButton>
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
  return (
    <span className="flex gap-1" aria-label="Translations">
      {locales.map((locale) => {
        const done = translatedInto(entry, resource, locale);
        return (
          <span key={locale} title={done ? `${locale.toUpperCase()} complete` : `${locale.toUpperCase()} needs translation`} className={cn("rounded px-1 font-semibold uppercase", done ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-400")}>
            {locale}
          </span>
        );
      })}
    </span>
  );
}
