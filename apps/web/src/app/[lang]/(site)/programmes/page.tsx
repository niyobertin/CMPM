import { Network } from "lucide-react";
import { photos } from "@/content/photos";
import { getProgrammes } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ProgrammeCard } from "@/components/cards/programme-card";
import { PagedList } from "@/components/ui/paged-list";
import { SiteEmpty } from "@/components/ui/site-empty";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { FocusAreas } from "@/components/sections/focus-areas";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.work.title, t.pages.work.intro);
}

export default async function ProgrammesPage() {
  const [t, programmes] = await Promise.all([getDictionary(), getProgrammes()]);
  const work = t.pages.work;
  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.work)}
        title={work.title}
        intro={work.intro}
        image={photos.learningClass}
        actions={[
          { href: "/donate", label: t.nav.donate, variant: "donate" },
          { href: "/impact", label: t.nav.impact },
        ]}
      />
      <FocusAreas t={t.focus} />
      <Section tone="sand">
        <SectionHeading title={work.projectsTitle} />
        {programmes.length === 0 && <SiteEmpty icon={Network} {...t.empty.programmes} actionLabel={t.empty.backHome} />}
        <PagedList grid={4} labels={t.pagination} tone="site">
          {programmes.map((programme) => (
            <ProgrammeCard
              key={programme.slug}
              programme={programme}
              moreLabel={t.common.learnMore}
              statusLabel={work[programme.status]}
            />
          ))}
        </PagedList>
      </Section>
      <CtaBand />
    </>
  );
}
