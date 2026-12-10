import { ArrowRight, Quote } from "lucide-react";
import Image from "next/image";
import type { Testimonial } from "@/content/types";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

type TestimonialCardProps = {
  testimonial: Testimonial;
  /** When set, the card shows a "Read more" link to the full story. */
  href?: string;
  moreLabel?: string;
  className?: string;
};

/** Quote card with the person's photo, name and role; links to the full story. */
export function TestimonialCard({ testimonial, href, moreLabel, className }: TestimonialCardProps) {
  return (
    <figure className={cn("flex h-full flex-col rounded-2xl bg-white p-7 shadow-card sm:p-8", className)}>
      <Quote className="size-9 text-accent-600" aria-hidden />
      <blockquote className="mt-4 line-clamp-5 font-display text-xl leading-snug font-semibold text-ink-900 sm:text-2xl">
        “{testimonial.quote}”
      </blockquote>
      <figcaption className="mt-auto flex items-center gap-4 pt-6">
        <Image
          src={testimonial.image.src}
          alt={testimonial.image.alt}
          width={56}
          height={56}
          className="size-14 rounded-full object-cover ring-2 ring-brand-100"
        />
        <div>
          <p className="font-bold text-ink-900">{testimonial.name}</p>
          <p className="text-sm text-ink-500">{testimonial.role}</p>
        </div>
      </figcaption>
      {href && moreLabel && (
        <LocalizedLink
          href={href}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-900 transition-colors hover:text-brand-700 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          {moreLabel}
          <ArrowRight className="size-4 text-brand-600" aria-hidden />
        </LocalizedLink>
      )}
    </figure>
  );
}
