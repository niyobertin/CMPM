import type { Metadata } from "next";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { requirePermission } from "@/auth/guard";
import { can } from "@/auth/permissions";
import { countMediaUsage, listMedia, type MediaItem } from "@/cms/admin-store";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { inputClass } from "@/components/admin/controls";
import { MediaProvider, UploadButton } from "@/components/admin/media-picker";
import { PageHeader } from "@/components/admin/page-header";
import { SubmitButton } from "@/components/admin/submit-button";
import { deleteMediaAction, updateMediaAction } from "./actions";

export const metadata: Metadata = { title: "Media library" };

export default async function MediaPage() {
  const user = await requirePermission("content:read");
  const canWrite = can(user.role, "media:write");
  const items = await listMedia();
  const usage = await Promise.all(items.map((item) => countMediaUsage(item.url)));

  return (
    <MediaProvider initial={[]}>
      <PageHeader
        title="Media library"
        description="Photos you can use anywhere on the website. Uploads are resized and location data is removed automatically."
        actions={canWrite && <UploadButton />}
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, index) => (
          <MediaCard key={item.id} item={item} usedBy={usage[index]} canWrite={canWrite} />
        ))}
      </ul>
    </MediaProvider>
  );
}

function MediaCard({ item, usedBy, canWrite }: { item: MediaItem; usedBy: number; canWrite: boolean }) {
  const builtIn = item.url.startsWith("/images/");
  return (
    <li className="overflow-hidden rounded-xl border border-ink-100 bg-white shadow-xs">
      <div className="relative aspect-[4/3] bg-ink-100">
        <Image src={item.url} alt={item.alt.en} fill sizes="(min-width: 1024px) 33vw, 50vw" className="object-cover" />
      </div>
      <form action={updateMediaAction.bind(null, item.id)} className="space-y-2 p-3">
        <label className="sr-only" htmlFor={`alt-${item.id}`}>Description</label>
        <input id={`alt-${item.id}`} name="alt.en" defaultValue={item.alt.en} required disabled={!canWrite} className={inputClass} />
        {(["fr", "sw", "rw"] as const).map((locale) => (
          <input key={locale} type="hidden" name={`alt.${locale}`} value={item.alt[locale] ?? ""} />
        ))}
        <div className="flex items-center justify-between gap-2 text-xs text-ink-500">
          <span>{usedBy > 0 ? `Used in ${usedBy} item${usedBy > 1 ? "s" : ""}` : "Not used yet"}</span>
          {canWrite && (
            <span className="flex gap-1">
              <SubmitButton variant="ghost">Save</SubmitButton>
              {!builtIn && (
                <ConfirmButton
                  message={usedBy > 0 ? `This image is used in ${usedBy} item(s). Delete it anyway? Those items will show a broken image.` : "Delete this image? This cannot be undone."}
                  formAction={deleteMediaAction.bind(null, item.id)}
                  className="text-danger"
                >
                  <Trash2 className="size-4" aria-label="Delete" />
                </ConfirmButton>
              )}
            </span>
          )}
        </div>
      </form>
    </li>
  );
}
