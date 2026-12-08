import { TestimonialCard } from "@/components/cards/testimonial-card";
import type { Testimonial } from "@/content/types";

type TestimonialMarqueeProps = { testimonials: Testimonial[]; showStory?: boolean; label: string };

/** Enough cards in one copy to fill a wide screen before the loop repeats. */
const MIN_PER_COPY = 4;
/** Seconds each card takes to pass: slow enough to read a quote, slower still for a full story. */
const SECONDS_PER_CARD = { quote: 9, story: 18 };

/**
 * Testimonials on one line that drift left and loop forever (pure CSS, no JS).
 * The second copy only closes the loop, so screen readers skip it.
 */
export function TestimonialMarquee({ testimonials, showStory, label }: TestimonialMarqueeProps) {
  if (testimonials.length === 0) return null;
  const repeat = Math.ceil(MIN_PER_COPY / testimonials.length);
  const copy = Array.from({ length: repeat }, () => testimonials).flat();
  const style = { "--marquee-duration": `${copy.length * SECONDS_PER_CARD[showStory ? "story" : "quote"]}s` } as React.CSSProperties;

  return (
    <div className="marquee -mx-4 sm:-mx-6 lg:-mx-8" role="region" aria-label={label}>
      <div className="marquee-track" style={style}>
        <Copy cards={copy} originals={testimonials.length} showStory={showStory} />
        <Copy cards={copy} originals={testimonials.length} showStory={showStory} hidden />
      </div>
    </div>
  );
}

type CopyProps = { cards: Testimonial[]; originals: number; showStory?: boolean; hidden?: boolean };

/** One run of cards. Only the first `originals` cards of the first copy are read out; the rest repeat them. */
function Copy({ cards, originals, showStory, hidden }: CopyProps) {
  return (
    <ul className="flex gap-6 py-2 pr-6" aria-hidden={hidden || undefined} inert={hidden || undefined}>
      {cards.map((testimonial, index) => (
        <li key={`${testimonial.slug}-${index}`} className="w-80 shrink-0 snap-start sm:w-96" aria-hidden={!hidden && index >= originals ? true : undefined}>
          <TestimonialCard testimonial={testimonial} showStory={showStory} />
        </li>
      ))}
    </ul>
  );
}
