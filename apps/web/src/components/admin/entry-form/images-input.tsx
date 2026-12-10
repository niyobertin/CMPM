"use client";

import { ArrowLeft, ArrowRight, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { LocalizedPhoto } from "@cmp/shared/localized";
import { buttonStyles } from "@/components/ui/button";
import { imageUpload } from "@cmp/shared/uploads";
import { MediaPicker } from "../media-picker";

type ImagesInputProps = { id: string; name: string; value: LocalizedPhoto[] };

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** An ordered list of photos (alt text comes from the media library). */
export function ImagesInput({ id, name, value }: ImagesInputProps) {
  const [photos, setPhotos] = useState(value);
  const [picking, setPicking] = useState(false);
  const isFull = photos.length >= imageUpload.maxGalleryPhotos;

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(photos)} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo, index) => (
          <li key={`${photo.src}-${index}`} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-ink-100">
            <Image src={photo.src} alt={photo.alt.en} fill sizes="160px" className="object-cover" />
            <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <TileButton label="Move left" onClick={() => setPhotos(move(photos, index, index - 1))} icon={ArrowLeft} />
              <TileButton label="Remove" onClick={() => setPhotos(photos.filter((_, i) => i !== index))} icon={X} />
              <TileButton label="Move right" onClick={() => setPhotos(move(photos, index, index + 1))} icon={ArrowRight} />
            </div>
          </li>
        ))}
        {!isFull && <li>
          <button
            id={id}
            type="button"
            onClick={() => setPicking(true)}
            className={buttonStyles({ variant: "outline", size: "sm", className: "aspect-[4/3] h-auto w-full flex-col border-dashed" })}
          >
            <ImagePlus className="size-5" aria-hidden /> Add photo
          </button>
        </li>}
      </ul>
      <p className="mt-2 text-caption text-ink-500" aria-live="polite">
        {photos.length} of {imageUpload.maxGalleryPhotos} photos{isFull && " — the gallery is full; remove one to add another"}
      </p>
      <MediaPicker open={picking} onClose={() => setPicking(false)} onSelect={(item) => setPhotos([...photos, { src: item.url, alt: item.alt }])} />
    </div>
  );
}

function TileButton({ label, onClick, icon: Icon }: { label: string; onClick: () => void; icon: typeof X }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="rounded-md bg-white/90 p-1 text-ink-800 shadow hover:bg-white">
      <Icon className="size-3.5" />
    </button>
  );
}
