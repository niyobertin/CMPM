import { ShieldCheck } from "lucide-react";
import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ButtonLink } from "@/components/ui/button";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.sponsor.title, t.pages.sponsor.intro);
}

// TODO(students): list students waiting for a sponsor (consented fields only) once the API exists.
export default async function SponsorPage() {
  const t = await getDictionary();
  const sponsor = t.pages.sponsor;
  return (
    <>
      <PageHero
        title={sponsor.title}
        intro={sponsor.intro}
        image={photos.learningGroup}
        actions={[{ href: "/contact", label: sponsor.cta, variant: "donate" }]}
      />
      <Section>
        <SectionHeading title={sponsor.stepsTitle} align="center" />
        <CardGrid>
          {sponsor.steps.map((step, index) => (
            <div key={step.title} className="h-full rounded-xl bg-sand-50 p-8">
              <span className="font-display text-5xl font-extrabold text-accent-500">{index + 1}</span>
              <h3 className="mt-4 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-ink-600">{step.text}</p>
            </div>
          ))}
        </CardGrid>
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <p className="inline-flex items-center gap-2 text-sm text-ink-600">
            <ShieldCheck className="size-4 text-brand-700" aria-hidden /> {sponsor.note}
          </p>
          <ButtonLink href="/donate?purpose=student&frequency=monthly#give" variant="donate" size="lg">
            {sponsor.cta}
          </ButtonLink>
        </div>
      </Section>
      <CtaBand />
    </>
  );
}
