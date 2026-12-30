"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { motion, type Variants } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Photo } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { StaggerItem } from "@/components/motion/stagger";

const slideMs = 7000;
const layer = "transition-[opacity,visibility] duration-700 motion-reduce:transition-none";
const round = "grid size-11 place-items-center rounded-full bg-brand-950/50 text-white hover:bg-brand-950/80 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none";

/** Each new slide brings its parts in one after another. */
const entrance: Variants = { hidden: {}, visible: { transition: { delayChildren: 0.25, staggerChildren: 0.15 } } };

/**
 * Every photo fills the screen behind its text on wide screens; `focus` keeps the faces in frame there.
 * A slide with a `size` shows its whole photo above the text on smaller screens, where filling would cut people off.
 */
export type HeroSlide = { image: Photo; content: React.ReactNode; focus?: string; size?: { width: number; height: number } };

/** Full-height crossfading hero. Photos download one slide ahead, to spare slow phones. */
export function HeroSlider({ slides, labels }: { slides: HeroSlide[]; labels: Dictionary["home"]["slider"] }) {
  const { active, seen, playing, show, load, togglePlaying } = useSlideshow(slides.length);
  return (
    <section data-hero className="relative isolate -mt-20 flex min-h-screen items-center overflow-hidden bg-brand-950">
      {slides.map((slide, index) => (
        <Backdrop key={slide.image.src} slide={slide} visible={index === active} loaded={seen.includes(index)} first={index === 0} onLoad={() => load(index + 1)} />
      ))}
      {/* All slides share one grid cell, so the hero never changes height between them. */}
      <div className="relative grid w-full self-stretch">
        {slides.map(({ image, content, size }, index) => (
          <motion.div
            key={image.src}
            inert={index !== active}
            variants={entrance}
            initial="hidden"
            animate={index === active ? "visible" : "hidden"}
            className={cn(
              "col-start-1 row-start-1 self-center px-4 pb-52 sm:px-20 sm:pb-56",
              size ? "flex flex-col items-center gap-6 pt-24 lg:self-end lg:pt-40" : "pt-40",
              layer,
              index !== active && "invisible opacity-0",
            )}
          >
            {content}
            {size && seen.includes(index) && <WholePhoto image={image} size={size} onLoad={() => load(index + 1)} />}
          </motion.div>
        ))}
      </div>
      <button type="button" aria-label={labels.previous} onClick={() => show(active - 1)} className={cn(round, "absolute top-1/2 left-4 hidden sm:grid")}>
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <button type="button" aria-label={labels.next} onClick={() => show(active + 1)} className={cn(round, "absolute top-1/2 right-4 hidden sm:grid")}>
        <ChevronRight className="size-5" aria-hidden />
      </button>
      {/* Sits above the highlight cards that overlap the bottom of the hero. */}
      <div className="absolute inset-x-0 bottom-36 flex items-center justify-center gap-1 sm:bottom-44">
        {slides.map(({ image }, index) => (
          <button key={image.src} type="button" aria-label={`${labels.show} ${index + 1}`} aria-current={index === active} onClick={() => show(index)} className="grid h-11 min-w-8 place-items-center">
            <span className={cn("h-2 rounded-full", index === active ? "w-6 bg-accent-500" : "w-2 bg-white/70")} />
          </button>
        ))}
        <button type="button" aria-label={playing ? labels.pause : labels.play} onClick={togglePlaying} className="grid size-11 place-items-center text-white">
          {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </button>
      </div>
    </section>
  );
}

type BackdropProps = { slide: HeroSlide; visible: boolean; loaded: boolean; first: boolean; onLoad: () => void };

/** A slide's full-screen photo and shading. It zooms out slowly each time the slide comes round. */
function Backdrop({ slide: { image, focus, size }, visible, loaded, first, onLoad }: BackdropProps) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden", size && "max-lg:hidden", layer, !visible && "invisible opacity-0")}>
      {loaded && (
        <Image
          src={image.src}
          alt={visible ? image.alt : ""}
          fill
          priority={first}
          sizes="100vw"
          onLoad={onLoad}
          className={cn("object-cover motion-safe:transition-transform motion-safe:duration-[8000ms] motion-safe:ease-out", focus, !visible && "motion-safe:scale-110")}
        />
      )}
      <div className="absolute inset-0 bg-brand-950/25" />
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-brand-950/50 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-brand-950/75 via-brand-950/35 to-transparent" />
    </div>
  );
}

/** The entire photo, scaled to fit, above the text on phones and tablets. */
function WholePhoto({ image, size, onLoad }: { image: Photo; size: NonNullable<HeroSlide["size"]>; onLoad: () => void }) {
  return (
    <StaggerItem className="order-first flex w-full justify-center lg:hidden">
      <Image
        src={image.src}
        alt={image.alt}
        {...size}
        sizes="100vw"
        onLoad={onLoad}
        // Width follows from the height available, so the photo is as large as it can be without cropping.
        style={{ "--ratio": size.width / size.height } as React.CSSProperties}
        className="h-auto w-[min(100%,calc(36svh*var(--ratio)))] rounded-2xl shadow-card-hover"
      />
    </StaggerItem>
  );
}

/** Which slide is up, which have been shown, and the timer that advances them unless paused or motion is reduced. */
function useSlideshow(count: number) {
  const [{ active, seen }, setState] = useState({ active: 0, seen: [0] });
  const [playing, setPlaying] = useState(true);

  // The following slide's photo is fetched ahead, so it is ready to fade in.
  const show = (index: number) => {
    const next = (index + count) % count;
    setState((state) => ({ active: next, seen: [...new Set([...state.seen, next, (next + 1) % count])] }));
  };
  const load = (index: number) => setState((state) => (state.seen.includes(index % count) ? state : { ...state, seen: [...state.seen, index % count] }));

  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => show(active + 1), slideMs);
    return () => clearTimeout(timer);
  });

  return { active, seen, playing, show, load, togglePlaying: () => setPlaying((value) => !value) };
}
