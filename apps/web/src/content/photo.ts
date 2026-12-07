import { pick, type LocalizedPhoto } from "@cmp/shared/localized";
import type { Locale } from "@/i18n/config";
import type { Photo } from "./types";

export function toPhoto(image: LocalizedPhoto, locale: Locale): Photo {
  return { src: image.src, alt: pick(image.alt, locale) };
}

export function toOptionalPhoto(image: LocalizedPhoto | null | undefined, locale: Locale): Photo | undefined {
  return image?.src ? toPhoto(image, locale) : undefined;
}
