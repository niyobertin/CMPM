import Image from "next/image";
import type { Photo } from "@/content/types";

type HeroBackdropProps = {
  image: Photo;
  /** Use the photo's alt text (home) or treat it as decoration (inner pages, where the title says it all). */
  decorative?: boolean;
};

/**
 * Hero background: slowly zooming photo under an even dark overlay, so white
 * text stays readable anywhere on it. Place inside a `relative isolate overflow-hidden` section.
 */
export function HeroBackdrop({ image, decorative = true }: HeroBackdropProps) {
  return (
    <>
      <Image
        src={image.src}
        alt={decorative ? "" : image.alt}
        fill
        priority
        sizes="100vw"
        className="-z-10 object-cover motion-safe:animate-ken-burns"
      />
      <div className="absolute inset-0 -z-10 bg-brand-950/70" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-brand-950/55 to-transparent" />
    </>
  );
}
