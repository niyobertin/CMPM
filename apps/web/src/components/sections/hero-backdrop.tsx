import Image from "next/image";
import type { Photo } from "@/content/types";
import { WaveEdge } from "@/components/ui/wave-edge";

type HeroBackdropProps = {
  image: Photo;
  /** Fill of the curved bottom edge — the background colour of the section that follows. */
  edgeColorClass?: string;
  /** Use the photo's alt text (home) or treat it as decoration (inner pages, where the title says it all). */
  decorative?: boolean;
};

/**
 * Hero background: slowly zooming photo, neutral dark overlay and a curved bottom edge.
 * Place inside a `relative isolate overflow-hidden` section.
 */
export function HeroBackdrop({ image, edgeColorClass = "text-white", decorative = true }: HeroBackdropProps) {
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
      <HeroOverlay edgeColorClass={edgeColorClass} />
    </>
  );
}

/** Dark overlay (darker on the text side, so white text stays readable) and the curved bottom edge. */
export function HeroOverlay({ edgeColorClass = "text-white" }: { edgeColorClass?: string }) {
  return (
    <>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/75 via-black/50 to-black/15" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-black/40 to-transparent" />
      <WaveEdge placement="bottom" colorClass={edgeColorClass} />
    </>
  );
}
