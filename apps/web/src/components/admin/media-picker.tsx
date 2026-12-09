"use client";

import { imageUpload } from "@cmp/shared/uploads";
import { prepareImage, uploadFailedMessage } from "@/lib/prepare-image";
import { UploadHint } from "./upload-hint";
import { Check, Loader2, Search, Upload, X } from "lucide-react";
import Image from "next/image";
import { createContext, use, useEffect, useRef, useState, useTransition } from "react";
import { uploadMedia, type PickerItem } from "@/app/admin/(panel)/media/actions";
import { buttonStyles } from "@/components/ui/button";
import { onlyOwnEvent } from "@/components/ui/modal";
import { inputClass } from "./controls";
import { toast } from "@/components/ui/toast-store";

type MediaLibrary = { items: PickerItem[]; add: (item: PickerItem) => void };

const MediaContext = createContext<MediaLibrary | null>(null);

/** Shares one media list between every image field of a form, so uploads appear everywhere. */
export function MediaProvider({ initial, children }: { initial: PickerItem[]; children: React.ReactNode }) {
  const [items, setItems] = useState(initial);
  const add = (item: PickerItem) => setItems((current) => [item, ...current]);
  return <MediaContext value={{ items, add }}>{children}</MediaContext>;
}

function useMediaLibrary(): MediaLibrary {
  const library = use(MediaContext);
  if (!library) throw new Error("MediaPicker must be inside MediaProvider");
  return library;
}

type MediaPickerProps = { open: boolean; onClose: () => void; onSelect: (item: PickerItem) => void; selectedUrl?: string };

/** Modal grid of the media library with search and upload. */
export function MediaPicker({ open, onClose, onSelect, selectedUrl }: MediaPickerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const { items } = useMediaLibrary();
  const shown = items.filter((item) => item.alt.en.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  const choose = (item: PickerItem) => {
    onSelect(item);
    onClose();
  };

  return (
    <dialog
      ref={dialog}
      onClose={onlyOwnEvent(onClose)}
      className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-black/50"
    >
      <div className="flex items-center gap-3 border-b border-ink-100 p-4">
        <h2 className="text-title font-bold">Choose an image</h2>
        <button type="button" onClick={onClose} className="ml-auto rounded-lg p-1.5 hover:bg-ink-50" aria-label="Close">
          <X className="size-5" />
        </button>
      </div>
      <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search images</span>
          <Search className="absolute top-2.5 left-3 size-4 text-ink-400" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by description" className={`${inputClass} pl-9`} />
        </label>
        <UploadButton onUploaded={choose} />
      </div>
      <ul className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-4">
        {shown.map((item) => (
          <li key={item.id}>
            <MediaTile item={item} selected={item.url === selectedUrl} onChoose={() => choose(item)} />
          </li>
        ))}
        {shown.length === 0 && <li className="col-span-full py-10 text-center text-body text-ink-500">No images match.</li>}
      </ul>
    </dialog>
  );
}

function MediaTile({ item, selected, onChoose }: { item: PickerItem; selected: boolean; onChoose: () => void }) {
  return (
    <button
      type="button"
      onClick={onChoose}
      className="group relative block aspect-[4/3] w-full overflow-hidden rounded-lg bg-ink-100 ring-brand-500 ring-offset-2 focus-visible:ring-2 focus-visible:outline-none"
    >
      <Image src={item.url} alt={item.alt.en} fill sizes="200px" className="object-cover transition-transform group-hover:scale-105" />
      <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1 text-left text-caption text-white">{item.alt.en}</span>
      {selected && (
        <span className="absolute top-2 right-2 rounded-full bg-brand-600 p-1 text-white">
          <Check className="size-3.5" aria-label="Selected" />
        </span>
      )}
    </button>
  );
}

/** Uploads straight from the picker; the new image is added to the library and chosen. */
export function UploadButton({ onUploaded }: { onUploaded?: (item: PickerItem) => void }) {
  const { add } = useMediaLibrary();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const upload = (file: File) => {
    setError("");
    startTransition(async () => {
      const prepared = await prepareImage(file);
      if ("error" in prepared) return setError(prepared.error);
      const form = new FormData();
      form.set("file", prepared.file);
      const result = await uploadMedia(form).catch(() => ({ ok: false as const, message: uploadFailedMessage }));
      if (!result.ok) return setError(result.message);
      add(result.item);
      onUploaded?.(result.item);
      toast.success("Photo uploaded to the media library.");
    });
  };

  return (
    <div>
      <label className={buttonStyles({ variant: "outline", size: "sm", className: "cursor-pointer" })}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
        {pending ? "Uploading…" : "Upload photo"}
        <input
          type="file"
          accept={imageUpload.accept}
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </label>
      <UploadHint />
      {error && <p role="alert" className="mt-1 text-caption font-semibold text-danger">{error}</p>}
    </div>
  );
}
