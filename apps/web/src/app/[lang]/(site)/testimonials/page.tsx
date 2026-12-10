import { BookOpenText } from "lucide-react";
import { getTestimonials } from "@/content/community";
import { photos } from "@/content/photos";
import { getProgrammes } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { StoryCard } from "@/components/cards/story-card";
import { TestimonialCard } from "@/components/cards/testimonial-card";
import { PagedList } from "@/components/ui/paged-list";
import { ShowMoreGrid } from "@/components/ui/show-more-grid";
import { SiteEmpty } from "@/components/ui/site-empty";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.testimonials.title, t.pages.testimonials.intro);
}

export default async function TestimonialsPage() {
  const [t, testimonials, programmes] = await Promise.all([getDictionary(), getTestimonials(), getProgrammes()]);
  const page = t.pages.testimonials;
  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.testimonials)} title={page.title} intro={page.intro} image={photos.mothersAndChildren} />
      <Section tone="sky">
        <ShowMoreGrid moreLabel={page.moreTitle}>
          {testimonials.map((testimonial) => (
            <TestimonialCard
              key={testimonial.slug}
              testimonial={testimonial}
              href={`/testimonials/${testimonial.slug}`}
              moreLabel={t.common.readMore}
            />
          ))}
        </ShowMoreGrid>
      </Section>
      <Section>
        <SectionHeading title={page.storiesTitle} intro={page.storiesIntro} align="center" />
        {programmes.length === 0 && <SiteEmpty icon={BookOpenText} {...t.empty.stories} actionLabel={t.empty.backHome} />}
        <PagedList grid={2} labels={t.pagination} tone="site">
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
        </PagedList>
      </Section>
      <CtaBand />
    </>
  );
}
