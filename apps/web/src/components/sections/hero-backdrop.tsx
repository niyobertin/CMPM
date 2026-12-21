import Image from "next/image";
import type { Photo } from "@/content/types";

type HeroBackdropProps = {
  image: Photo;
  /** Use the photo's alt text (home) or treat it as decoration (inner pages, where the title says it all). */
  decorative?: boolean;
};

/**
 * Hero background: slowly zooming photo under a light tint plus gradients at the top
 * (header) and bottom (text), so the photo stays clear while white text stays readable. Place inside a `relative isolate overflow-hidden` section.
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
      <div className="absolute inset-0 -z-10 bg-brand-950/25" />
      <div className="absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-brand-950/50 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-gradient-to-t from-brand-950/75 via-brand-950/35 to-transparent" />
    </>
  );
}
