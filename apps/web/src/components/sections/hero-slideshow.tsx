"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { Photo } from "@/content/types";
import { cn } from "@/lib/cn";

export type HeroSlide = { photo: Photo; caption: string };
export type HeroSlideshowLabels = { region: string; pause: string; play: string };

/** How long each photo stays before the next one fades in. */
const SLIDE_MS = 6000;

type HeroSlideshowProps = { slides: HeroSlide[]; labels: HeroSlideshowLabels; children: ReactNode };

/**
 * Looping, cross-fading hero photos behind the server-rendered hero text (`children`),
 * with pause, dots and the current caption underneath it.
 * Place inside a `relative isolate overflow-hidden` section.
 */
export function HeroSlideshow({ slides, labels, children }: HeroSlideshowProps) {
  const [active, setActive] = useState(0);
  const [isPaused, setPaused] = useState(false);
  useAutoAdvance({ count: slides.length, active, isPaused, onAdvance: setActive });
  return (
    <>
      <SlidePhotos slides={slides} active={active} />
      {children}
      <div role="group" aria-label={labels.region} className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2">
        <PauseButton isPaused={isPaused} labels={labels} onToggle={() => setPaused(!isPaused)} />
        <SlideDots slides={slides} active={active} onSelect={setActive} />
        <p aria-live={isPaused ? "polite" : "off"} className="basis-full text-sm text-ink-100 sm:basis-auto">
          {slides[active]?.caption}
        </p>
      </div>
    </>
  );
}

/** All photos stacked; only the active one is visible and slowly zooms. Sits under the overlay (-z-10). */
function SlidePhotos({ slides, active }: { slides: HeroSlide[]; active: number }) {
  return (
    <div className="absolute inset-0 -z-20">
      {slides.map((slide, index) => (
        <Image
          key={slide.photo.src}
          src={slide.photo.src}
          alt=""
          fill
          priority={index === 0}
          sizes="100vw"
          className={cn(
            "object-cover transition-opacity duration-1000",
            index === active ? "opacity-100 motion-safe:animate-ken-burns" : "opacity-0",
          )}
        />
      ))}
    </div>
  );
}

type PauseButtonProps = { isPaused: boolean; labels: HeroSlideshowLabels; onToggle: () => void };

function PauseButton({ isPaused, labels, onToggle }: PauseButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isPaused ? labels.play : labels.pause}
      className="grid size-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
    >
      {isPaused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
    </button>
  );
}

type SlideDotsProps = { slides: HeroSlide[]; active: number; onSelect: (index: number) => void };

function SlideDots({ slides, active, onSelect }: SlideDotsProps) {
  return (
    <div className="flex">
      {slides.map((slide, index) => (
        <button
          key={slide.photo.src}
          type="button"
          onClick={() => onSelect(index)}
          aria-label={slide.caption}
          aria-current={index === active}
          className="group p-1.5"
        >
          <span
            className={cn(
              "block size-2.5 rounded-full transition-colors",
              index === active ? "bg-accent-400" : "bg-white/50 group-hover:bg-white/80",
            )}
          />
        </button>
      ))}
    </div>
  );
}

type AutoAdvanceOptions = { count: number; active: number; isPaused: boolean; onAdvance: (index: number) => void };

/** Moves to the next photo after SLIDE_MS; the wait restarts whenever the photo changes (including a dot click). */
function useAutoAdvance({ count, active, isPaused, onAdvance }: AutoAdvanceOptions) {
  useEffect(() => {
    if (isPaused || count < 2) return;
    const timer = window.setTimeout(() => onAdvance((active + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [count, active, isPaused, onAdvance]);
}
