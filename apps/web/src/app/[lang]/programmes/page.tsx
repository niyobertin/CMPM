import { photos } from "@/content/photos";
import { getProgrammes } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ProgrammeCard } from "@/components/cards/programme-card";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { FocusAreas } from "@/components/sections/focus-areas";
import { PageHero } from "@/components/sections/page-hero";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.work.title, t.pages.work.intro);
}

export default async function ProgrammesPage() {
  const [t, programmes] = await Promise.all([getDictionary(), getProgrammes()]);
  const work = t.pages.work;
  return (
    <>
      <PageHero
        title={work.title}
        intro={work.intro}
        image={photos.learningClass}
        actions={[
          { href: "/donate", label: t.nav.donate, variant: "donate" },
          { href: "/impact", label: t.nav.impact },
        ]}
      />
      <FocusAreas t={t.focus} moreLabel={t.common.learnMore} />
      <Section tone="sand">
        <SectionHeading title={work.projectsTitle} />
        <CardGrid cols={4}>
          {programmes.map((programme) => (
            <ProgrammeCard
              key={programme.slug}
              programme={programme}
              moreLabel={t.common.learnMore}
              statusLabel={work[programme.status]}
            />
          ))}
        </CardGrid>
      </Section>
      <CtaBand />
    </>
  );
}
