import { photos } from "@/content/photos";
import { getProgrammes } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { StoryCard } from "@/components/cards/story-card";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { ImpactStats } from "@/components/sections/impact-stats";
import { PageHero } from "@/components/sections/page-hero";
import { TestimonialBand } from "@/components/sections/testimonial-band";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.impact.title, t.pages.impact.intro);
}

export default async function ImpactPage() {
  const [t, programmes] = await Promise.all([getDictionary(), getProgrammes()]);
  const impact = t.pages.impact;
  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.impact)}
        title={impact.title}
        intro={impact.intro}
        image={photos.crowdHills}
        actions={[
          { href: "/donate", label: t.nav.donate, variant: "donate" },
          { href: "/programmes", label: t.nav.work },
        ]}
      />
      <ImpactStats />
      {programmes.length > 0 && (
        <Section>
          <SectionHeading title={impact.storiesTitle} intro={impact.storiesIntro} />
          <CardGrid cols={2}>
            {programmes.map((programme) => (
              <StoryCard
                key={programme.slug}
                href={`/programmes/${programme.slug}`}
                image={programme.image}
                focus={programme.focus}
                title={t.focus[programme.focus].title}
                text={programme.summary}
                moreLabel={t.common.readStory}
              />
            ))}
          </CardGrid>
        </Section>
      )}
      <TestimonialBand />
      <CtaBand />
    </>
  );
}
