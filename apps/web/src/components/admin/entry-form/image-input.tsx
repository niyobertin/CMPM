"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { primaryText, type LocalizedPhoto } from "@cmp/shared/localized";
import type { Locale } from "@/i18n/config";
import { buttonStyles } from "@/components/ui/button";
import { helpClass } from "../controls";
import { MediaPicker } from "../media-picker";
import { LocalizedInput } from "./localized-input";

type ImageInputProps = { id: string; name: string; value: LocalizedPhoto | null; active: Locale };

/** A single image with translated alt text. */
export function ImageInput({ id, name, value, active }: ImageInputProps) {
  const [photo, setPhoto] = useState(value);
  const [picking, setPicking] = useState(false);

  return (
    <div className="space-y-3">
      <input type="hidden" name={`${name}.src`} value={photo?.src ?? ""} />
      <div className="flex flex-wrap items-start gap-4">
        <Preview photo={photo} />
        <div className="flex flex-col gap-2">
          <button id={id} type="button" onClick={() => setPicking(true)} className={buttonStyles({ variant: "outline", size: "sm" })}>
            <ImagePlus className="size-4" aria-hidden /> {photo ? "Change image" : "Choose image"}
          </button>
          {photo && (
            <button type="button" onClick={() => setPhoto(null)} className={buttonStyles({ variant: "ghost", size: "sm", className: "text-danger" })}>
              <Trash2 className="size-4" aria-hidden /> Remove
            </button>
          )}
        </div>
      </div>
      {photo && (
        <div key={photo.src}>
          <label htmlFor={`${id}-alt`} className="mb-1 block text-caption font-semibold text-ink-700">
            Image description (alt text)
          </label>
          <LocalizedInput id={`${id}-alt`} name={`${name}.alt`} value={photo.alt} active={active} label="Image description" />
          <p className={helpClass}>Describe the photo for people using screen readers.</p>
        </div>
      )}
      <MediaPicker open={picking} onClose={() => setPicking(false)} selectedUrl={photo?.src} onSelect={(item) => setPhoto({ src: item.url, alt: item.alt })} />
    </div>
  );
}

function Preview({ photo }: { photo: LocalizedPhoto | null }) {
  return (
    <div className="relative aspect-[4/3] w-48 overflow-hidden rounded-lg border border-dashed border-ink-200 bg-ink-50">
      {photo ? (
        <Image src={photo.src} alt={primaryText(photo.alt)} fill sizes="192px" className="object-cover" />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-caption text-ink-400">No image</span>
      )}
    </div>
  );
}
