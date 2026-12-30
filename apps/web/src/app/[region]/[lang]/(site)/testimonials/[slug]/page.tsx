import Image from "next/image";
import { notFound } from "next/navigation";
import { paragraphs } from "@cmp/shared/localized";
import { getTestimonial, getTestimonialSlugs, getTestimonials } from "@/content/community";
import { photos } from "@/content/photos";
import type { FocusArea, Photo } from "@/content/types";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata, summarize } from "@/lib/metadata";
import { slugParams } from "@/lib/static-params";
import { trail } from "@/lib/trail";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { TestimonialCard } from "@/components/cards/testimonial-card";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

/** Banner photo for each focus area; the person's own portrait stays their avatar. */
const heroPhotos: Record<FocusArea, Photo> = {
  shelter: photos.newHouseFamily,
  water: photos.waterTanks,
  light: photos.solarGroup,
  learning: photos.learningClass,
};

export async function generateStaticParams() {
  return slugParams(await getTestimonialSlugs());
}

/** The whole page depends on the slug, so let this route block instead of streaming an empty shell. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[region]/[lang]/testimonials/[slug]">) {
  const testimonial = await getTestimonial((await params).slug);
  if (!testimonial) return {};
  // Someone who told two stories needs two titles: add the start of the quote.
  const repeated = (await getTestimonials()).filter((item) => item.name === testimonial.name).length > 1;
  const title = repeated ? `${testimonial.name}: ${summarize(testimonial.quote, 45)}` : testimonial.name;
  return pageMetadata({ path: `/testimonials/${testimonial.slug}`, title, description: testimonial.quote, image: testimonial.image.src });
}

export default async function TestimonialPage({ params }: PageProps<"/[region]/[lang]/testimonials/[slug]">) {
  const { slug } = await params;
  const [t, testimonial, all] = await Promise.all([getDictionary(), getTestimonial(slug), getTestimonials()]);
  if (!testimonial) notFound();
  const others = all.filter((item) => item.slug !== slug).slice(0, 3);

  return (
    <>
      <PageHero
        breadcrumbs={trail(t, testimonial.name, { href: "/testimonials", label: t.nav.testimonials })}
        eyebrow={testimonial.role}
        title={testimonial.name}
        intro={testimonial.quote}
        image={heroPhotos[testimonial.focus]}
      />
      <Section>
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <div className="flex items-center gap-4 border-b border-ink-100 pb-6">
              <Image
                src={testimonial.image.src}
                alt={testimonial.image.alt}
                width={64}
                height={64}
                className="size-16 rounded-full object-cover ring-2 ring-brand-100"
              />
              <div>
                <p className="font-bold text-ink-900">{testimonial.name}</p>
                <p className="text-sm text-ink-500">{testimonial.role}</p>
              </div>
            </div>
            <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink-700">
              {paragraphs(testimonial.story).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </Reveal>
        </div>
      </Section>
      {others.length > 0 && (
        <Section tone="sky">
          <SectionHeading title={t.pages.testimonials.moreTitle} />
          <CardGrid>
            {others.map((item) => (
              <TestimonialCard key={item.slug} testimonial={item} href={`/testimonials/${item.slug}`} moreLabel={t.common.readMore} />
            ))}
          </CardGrid>
        </Section>
      )}
      <CtaBand />
    </>
  );
}
