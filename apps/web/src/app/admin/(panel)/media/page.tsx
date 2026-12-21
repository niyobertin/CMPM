import type { Metadata } from "next";
import Image from "next/image";
import { FileQuestion, ImageIcon, ImageOff, Link2, Trash2 } from "lucide-react";
import { ListControls } from "@/components/admin/list-controls";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { applyListView, readListView } from "@/lib/list-view";
import { pageFromParams } from "@/lib/pagination";
import { UrlPagination } from "@/components/ui/url-pagination";
import { EmptyList } from "@/components/admin/empty-list";
import { requirePermission } from "@/auth/guard";
import { can } from "@cmp/shared/permissions";
import { primaryText } from "@cmp/shared/localized";
import { listMedia, type MediaItem } from "@/cms/admin-store";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { MediaProvider, UploadButton } from "@/components/admin/media-picker";
import { PageHeader } from "@/components/admin/page-header";
import { deleteMediaAction, updateMediaAction } from "./actions";
import { AltModal } from "./alt-modal";

export const metadata: Metadata = { title: "Media library" };

export default async function MediaPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requirePermission("content:read");
  const canWrite = can(user.role, "media:write");
  const [all, params] = await Promise.all([listMedia(true), searchParams]);
  const items = applyListView(all, await readListView(params), (item) => item.createdAt);
  const used = items.filter((item) => (item.usedBy ?? 0) > 0).length;
  const undescribed = items.filter((item) => !primaryText(item.alt)).length;
  const { shown, page, pageSize, offset } = pageFromParams(items, params);

  return (
    <MediaProvider initial={[]}>
      <PageHeader
        title="Media library"
        actions={canWrite && <UploadButton />}
      />
      <StatGrid>
        <StatCard icon={ImageIcon} label="Photos and videos" value={items.length} hint={`${items.filter((item) => item.kind === "video").length} videos`} />
        <StatCard icon={Link2} label="In use" value={used} tone="sky" />
        <StatCard icon={ImageOff} label="Not used yet" value={items.length - used} tone="ink" />
        <StatCard icon={FileQuestion} label="No description" value={undescribed} tone={undescribed ? "accent" : "ink"} />
      </StatGrid>
      <ListControls params={params} shown={items.length} total={all.length} dateLabel="uploaded" />
      {items.length === 0 && <EmptyList icon={ImageIcon} title="Nothing here yet" description="Upload photos and videos here once and use them anywhere on the website." filtered={all.length > 0} clearHref="/admin/media" action={canWrite && <UploadButton />} />}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((item, i) => (
          <MediaCard key={item.id} n={offset + i + 1} item={item} usedBy={item.usedBy ?? 0} canWrite={canWrite} />
        ))}
      </ul>
      <UrlPagination params={params} page={page} pageSize={pageSize} total={items.length} />
    </MediaProvider>
  );
}

function MediaCard({ n, item, usedBy, canWrite }: { n: number; item: MediaItem; usedBy: number; canWrite: boolean }) {
  const builtIn = item.url.startsWith("/images/");
  return (
    <li className="overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
      <div className="relative aspect-[4/3] bg-ink-100">
        {item.kind === "video" ? (
          <video src={item.url} poster={item.posterUrl ?? undefined} controls preload="metadata" playsInline aria-label={primaryText(item.alt)} className="absolute inset-0 size-full bg-black object-contain" />
        ) : (
          <Image src={item.url} alt={primaryText(item.alt)} fill sizes="(min-width: 1024px) 33vw, 50vw" className="object-cover" />
        )}
        <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-white/90 px-1.5 text-caption font-semibold text-ink-700 tabular-nums shadow-xs">{n}</span>
      </div>
      <div className="space-y-2 p-3">
        <p className="line-clamp-2 min-h-10 text-body">{primaryText(item.alt) || "No description yet"}</p>
        <div className="flex items-center justify-between gap-2 text-caption text-ink-500">
          <span>{usedBy > 0 ? `Used in ${usedBy} item${usedBy > 1 ? "s" : ""}` : "Not used yet"}</span>
          {canWrite && (
            <span className="flex gap-1">
              <AltModal alt={item.alt} action={updateMediaAction.bind(null, item.id)} />
              {!builtIn && (
                <form>
                  <ConfirmButton
                    message={usedBy > 0 ? `This ${item.kind} is used in ${usedBy} item(s). Delete it anyway? Those items will show a broken ${item.kind}.` : `Delete this ${item.kind}? This cannot be undone.`}
                    formAction={deleteMediaAction.bind(null, item.id)}
                    label={`Delete ${item.kind}`}
                    className="text-danger"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </ConfirmButton>
                </form>
              )}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
