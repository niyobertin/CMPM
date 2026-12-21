"use client";

import { Images, Play } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import type { GalleryPhoto, GalleryTag } from "@/content/types";
import { cn } from "@/lib/cn";
import { gridPageSizes } from "@/lib/pagination";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PaginationBar, type PaginationLabels } from "@/components/ui/pagination-bar";
import { usePagedItems } from "@/components/ui/use-paged-items";
import { duration, ease } from "@/components/motion/tokens";
import { Lightbox, type LightboxLabels } from "./lightbox";

type Filter = GalleryTag | "all";

type GalleryGridProps = {
  photos: GalleryPhoto[];
  lightboxLabels: LightboxLabels;
  /** Omit to hide the filter bar. */
  filters?: { label: string; options: { value: Filter; label: string }[] };
  /** Shown when a category has no photos, with a button back to every photo. */
  emptyFilter?: { title: string; text: string; clear: string };
  pagination?: PaginationLabels;
};

/** Photo grid with animated filtering and a lightbox. */
export function GalleryGrid({ photos, lightboxLabels, filters, emptyFilter, pagination }: GalleryGridProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const matching = filter === "all" ? photos : photos.filter((photo) => photo.tag === filter);
  const { visible, pager, top } = usePagedItems(matching, { sizes: gridPageSizes, resetKey: filter });

  return (
    <>
      {filters && <FilterBar {...filters} value={filter} onChange={setFilter} />}
      {matching.length === 0 && emptyFilter && (
        <EmptyState icon={Images} title={emptyFilter.title} description={emptyFilter.text}
          action={<button type="button" onClick={() => setFilter("all")} className={buttonStyles({ variant: "outline", className: "rounded-full" })}>{emptyFilter.clear}</button>} />
      )}
      <div ref={top} className="scroll-mt-28" />
      <motion.ul layout className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {visible.map((photo, index) => (
            <motion.li
              key={`${photo.tag}-${photo.src}-${index}`}
              layout
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <PhotoTile photo={photo} onOpen={() => setOpenIndex(index)} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      <PaginationBar {...pager} labels={pagination} tone="site" />
      <Lightbox photos={visible} index={openIndex} labels={lightboxLabels} onChange={setOpenIndex} />
    </>
  );
}

function PhotoTile({ photo, onOpen }: { photo: GalleryPhoto; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-ink-100 shadow-card focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none"
    >
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes="(min-width: 1024px) 33vw, 50vw"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <span className="absolute inset-0 bg-ink-900/0 transition-colors duration-300 group-hover:bg-ink-900/20" />
      {/* The description shows on hover (and on keyboard focus), over a soft dark fade at the bottom of the photo. */}
      <span className="absolute inset-x-0 bottom-0 translate-y-1 bg-gradient-to-t from-ink-950/85 to-transparent p-3 pt-10 text-left text-sm leading-snug font-medium text-white opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
        <span className="line-clamp-3">{photo.alt}</span>
      </span>
      {photo.video && (
        <span className="absolute inset-0 grid place-items-center" aria-hidden>
          <span className="grid size-14 place-items-center rounded-full bg-ink-900/70 text-white shadow-card backdrop-blur-sm"><Play className="size-6 translate-x-0.5" /></span>
        </span>
      )}
    </button>
  );
}

type FilterBarProps = NonNullable<GalleryGridProps["filters"]> & { value: Filter; onChange: (value: Filter) => void };

function FilterBar({ label, options, value, onChange }: FilterBarProps) {
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      <span className="mr-2 font-bold text-ink-900">{label}:</span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "relative isolate rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
            value === option.value ? "border-accent-700 text-white" : "border-ink-200 text-ink-800 hover:border-brand-400",
          )}
        >
          {value === option.value && (
            <motion.span layoutId="gallery-filter" className="absolute inset-0 -z-10 rounded-full bg-accent-700" />
          )}
          {option.label}
        </button>
      ))}
    </div>
  );
}
