"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useEffect } from "react";
import type { Photo } from "@/content/types";
import { duration, ease } from "@/components/motion/tokens";

export type LightboxLabels = { close: string; next: string; previous: string };

/** A photo, or a video (with the photo as its thumbnail). */
type Item = Photo & { video?: string };

type LightboxProps = {
  photos: Item[];
  index: number | null;
  labels: LightboxLabels;
  onChange: (index: number | null) => void;
};

/** Full-screen photo and video viewer with keyboard (←, →, Esc) support. */
export function Lightbox({ photos, index, labels, onChange }: LightboxProps) {
  const step = (delta: number) => index !== null && onChange((index + delta + photos.length) % photos.length);
  useLightboxKeys(index !== null, { close: () => onChange(null), next: () => step(1), prev: () => step(-1) });
  const photo = index !== null ? photos[index] : undefined;

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/95 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => onChange(null)}
        >
          <motion.figure
            key={photo.src}
            className="relative h-[80vh] w-full max-w-5xl"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: duration.base, ease: ease.out }}
            onClick={(event) => event.stopPropagation()}
          >
            {photo.video ? (
              <video src={photo.video} poster={photo.src} controls autoPlay playsInline preload="metadata" aria-label={photo.alt} className="size-full object-contain" />
            ) : (
              <Image src={photo.src} alt={photo.alt} fill sizes="100vw" className="object-contain" />
            )}
            <figcaption className="absolute inset-x-0 -bottom-8 text-center text-sm text-ink-100">{photo.alt}</figcaption>
          </motion.figure>
          <LightboxButton label={labels.close} className="top-4 right-4" onClick={() => onChange(null)} icon={X} />
          <LightboxButton label={labels.previous} className="top-1/2 left-4" onClick={() => step(-1)} icon={ChevronLeft} />
          <LightboxButton label={labels.next} className="top-1/2 right-4" onClick={() => step(1)} icon={ChevronRight} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

type LightboxButtonProps = { label: string; className: string; onClick: () => void; icon: typeof X };

function LightboxButton({ label, className, onClick, icon: Icon }: LightboxButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={`absolute inline-flex size-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/25 ${className}`}
    >
      <Icon className="size-6" aria-hidden />
    </button>
  );
}

type KeyActions = { close: () => void; next: () => void; prev: () => void };

function useLightboxKeys(isOpen: boolean, actions: KeyActions) {
  useEffect(() => {
    if (!isOpen) return;
    const keyMap: Record<string, () => void> = { Escape: actions.close, ArrowRight: actions.next, ArrowLeft: actions.prev };
    const handleKey = (event: KeyboardEvent) => keyMap[event.key]?.();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, actions]);
}
