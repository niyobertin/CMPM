import { Quote } from "lucide-react";
import Image from "next/image";
import { paragraphs } from "@cmp/shared/localized";
import type { Testimonial } from "@/content/types";
import { cn } from "@/lib/cn";

type TestimonialCardProps = { testimonial: Testimonial; showStory?: boolean; className?: string };

/** Quote card with the person's photo, name and role. */
export function TestimonialCard({ testimonial, showStory = false, className }: TestimonialCardProps) {
  return (
    <figure className={cn("flex h-full flex-col rounded-2xl bg-white p-7 shadow-card sm:p-8", className)}>
      <Quote className="size-9 text-accent-500" aria-hidden />
      <blockquote className="mt-4 font-display text-xl leading-snug font-semibold text-ink-900 sm:text-2xl">
        “{testimonial.quote}”
      </blockquote>
      {showStory && (
        <div className="mt-4 space-y-3 leading-relaxed text-ink-600">
          {paragraphs(testimonial.story).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      )}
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
    </figure>
  );
}
