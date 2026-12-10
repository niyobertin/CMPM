import Image from "next/image";
import type { Photo } from "@/content/types";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

/** Four photos in a two-by-two grid with the right column dropped lower, as in the reference. */
export function PhotoCollage({ photos }: { photos: Photo[] }) {
  return (
    <Stagger className="grid grid-cols-2 gap-4 pb-12 sm:gap-6">
      {photos.map((photo, index) => (
        <StaggerItem key={photo.src} className={index % 2 === 1 ? "translate-y-12" : undefined}>
          <div className="relative aspect-4/5 overflow-hidden rounded-2xl shadow-card-hover">
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 25vw, 50vw" className="object-cover transition-transform duration-500 hover:scale-105" />
          </div>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
