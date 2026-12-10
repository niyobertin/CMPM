import { getTestimonials } from "@/content/community";
import { photos } from "@/content/photos";
import { getProgrammes } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { StoryCard } from "@/components/cards/story-card";
import { TestimonialCard } from "@/components/cards/testimonial-card";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.testimonials.title, t.pages.testimonials.intro);
}

export default async function TestimonialsPage() {
  const [t, testimonials, programmes] = await Promise.all([getDictionary(), getTestimonials(), getProgrammes()]);
  const page = t.pages.testimonials;
  return (
    <>
      <PageHero title={page.title} intro={page.intro} image={photos.mothersAndChildren} />
      <Section tone="sky">
        <SectionHeading title={t.home.testimonialsTitle} intro={t.home.testimonialsIntro} align="center" />
        <CardGrid cols={2}>
          {testimonials.map((testimonial) => (
            <TestimonialCard key={testimonial.slug} testimonial={testimonial} showStory />
          ))}
        </CardGrid>
      </Section>
      <Section>
        <SectionHeading title={page.storiesTitle} intro={page.storiesIntro} align="center" />
        <CardGrid cols={2}>
          {programmes.map((programme) => (
            <StoryCard
              key={programme.slug}
              href={`/programmes/${programme.slug}`}
              image={programme.gallery[0] ?? programme.image}
              focus={programme.focus}
              title={t.focus[programme.focus].title}
              text={programme.summary}
              moreLabel={t.common.readStory}
            />
          ))}
        </CardGrid>
      </Section>
      <CtaBand />
    </>
  );
}
