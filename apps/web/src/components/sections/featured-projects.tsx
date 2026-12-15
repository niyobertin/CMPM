import { getRegionalProgrammes } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { ProgrammeCard } from "@/components/cards/programme-card";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";

/** Up to three projects meant for this visitor's region (Rwanda or International), linking on to the full projects page. */
export async function FeaturedProjects() {
  const [t, programmes] = await Promise.all([getDictionary(), getRegionalProgrammes()]);
  const featured = programmes.filter((programme) => programme.status === "ongoing").slice(0, 3);
  if (featured.length === 0) return null;
  const work = t.pages.work;
  return (
    <Section tone="sand">
      <SectionHeading title={work.projectsTitle} action={{ href: "/programmes", label: work.allProjects }} />
      <CardGrid>
        {featured.map((programme) => (
          <ProgrammeCard key={programme.slug} programme={programme} moreLabel={t.common.learnMore} statusLabel={work[programme.status]} />
        ))}
      </CardGrid>
    </Section>
  );
}
