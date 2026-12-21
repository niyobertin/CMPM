"use client";

import { imageUpload, videoUpload, videoUploadHint } from "@cmp/shared/uploads";
import { uploadVideo } from "@/lib/upload-video";
import { prepareImage, uploadFailedMessage } from "@/lib/prepare-image";
import { UploadHint } from "./upload-hint";
import { Check, Film, Loader2, Play, Search, Upload, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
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

type MediaPickerProps = { open: boolean; onClose: () => void; onSelect: (item: PickerItem) => void; selectedUrl?: string; /** Which kind of file this field takes (default: photos). */ kind?: "image" | "video" };

/** Modal grid of the media library with search and upload. */
export function MediaPicker({ open, onClose, onSelect, selectedUrl, kind = "image" }: MediaPickerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const { items } = useMediaLibrary();
  const shown = items.filter((item) => (item.kind ?? "image") === kind && item.alt.en.toLowerCase().includes(query.toLowerCase()));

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
        <h2 className="text-title font-bold">{kind === "video" ? "Choose a video" : "Choose an image"}</h2>
        <button type="button" onClick={onClose} className="ml-auto rounded-lg p-1.5 hover:bg-ink-50" aria-label="Close">
          <X className="size-5" />
        </button>
      </div>
      <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">{kind === "video" ? "Search videos" : "Search images"}</span>
          <Search className="absolute top-2.5 left-3 size-4 text-ink-400" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by description" className={`${inputClass} pl-9`} />
        </label>
        <UploadButton onUploaded={choose} kind={kind} />
      </div>
      <ul className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-4">
        {shown.map((item) => (
          <li key={item.id}>
            <MediaTile item={item} selected={item.url === selectedUrl} onChoose={() => choose(item)} />
          </li>
        ))}
        {shown.length === 0 && <li className="col-span-full py-10 text-center text-body text-ink-500">{kind === "video" ? "No videos match." : "No images match."}</li>}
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
      {item.kind === "video" ? <VideoThumb item={item} /> : <Image src={item.url} alt={item.alt.en} fill sizes="200px" className="object-cover transition-transform group-hover:scale-105" />}
      <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1 text-left text-caption text-white">{item.alt.en}</span>
      {selected && (
        <span className="absolute top-2 right-2 rounded-full bg-brand-600 p-1 text-white">
          <Check className="size-3.5" aria-label="Selected" />
        </span>
      )}
    </button>
  );
}

/** Still picture of a video (Cloudinary's, or the first frame in the browser) with a play badge. */
export function VideoThumb({ item }: { item: PickerItem }) {
  return (
    <>
      {item.posterUrl ? <Image src={item.posterUrl} alt={item.alt.en} fill sizes="200px" className="object-cover" /> : <video src={`${item.url}#t=0.1`} preload="metadata" muted playsInline className="absolute inset-0 size-full object-cover" aria-label={item.alt.en} />}
      <span className="absolute top-2 left-2 grid size-7 place-items-center rounded-full bg-black/60 text-white"><Play className="size-3.5" aria-hidden /></span>
    </>
  );
}

/** Uploads straight from the picker; the new file is added to the library and chosen. `kind` limits what may be picked. */
export function UploadButton({ onUploaded, kind }: { onUploaded?: (item: PickerItem) => void; /** Omit to accept photos and videos (the media library page). */ kind?: "image" | "video" }) {
  const { add } = useMediaLibrary();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const [percent, setPercent] = useState<number | null>(null);
  const router = useRouter();

  const upload = (file: File) => {
    setError("");
    const isVideo = file.type.startsWith("video/") || /\.(mp4|webm)$/i.test(file.name);
    if (isVideo && kind === "image") return setError("Choose a photo here.");
    if (!isVideo && kind === "video") return setError(`Choose a ${videoUpload.formats} video here.`);
    if (isVideo) return uploadClip(file);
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

  const uploadClip = (file: File) => {
    setPercent(0);
    startTransition(async () => {
      const result = await uploadVideo(file, setPercent);
      setPercent(null);
      if (!result.ok) return setError(result.message);
      add(result.item);
      onUploaded?.(result.item);
      router.refresh(); // the library page lists it (a video does not go through a server action that refreshes it)
      toast.success("Video uploaded to the media library.");
    });
  };

  const accept = kind === "video" ? videoUpload.accept : kind === "image" ? imageUpload.accept : `${imageUpload.accept},${videoUpload.accept}`;
  const label = kind === "video" ? "Upload video" : kind === "image" ? "Upload photo" : "Upload photo or video";
  return (
    <div>
      <label className={buttonStyles({ variant: "outline", size: "sm", className: "cursor-pointer" })}>
        {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : kind === "video" ? <Film className="size-4" aria-hidden /> : <Upload className="size-4" aria-hidden />}
        {pending ? (percent === null ? "Uploading…" : `Uploading… ${percent}%`) : label}
        <input
          type="file"
          accept={accept}
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
      </label>
      {kind === "video" ? <p className="mt-1 text-caption text-ink-500">{videoUploadHint}</p> : <UploadHint />}
      {!kind && <p className="text-caption text-ink-500">Videos: {videoUploadHint}</p>}
      {error && <p role="alert" className="mt-1 text-caption font-semibold text-danger">{error}</p>}
    </div>
  );
}
