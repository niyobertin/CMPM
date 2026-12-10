import { Quote, ShieldCheck, Users } from "lucide-react";
import { photos } from "@/content/photos";
import { getPublicStudents } from "@/content/students";
import { intlLocales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { ChildrenBrowser } from "@/components/sponsorship/children-browser";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.sponsor.title, t.pages.sponsor.intro);
}

export default async function SponsorPage() {
  const [t, locale, children] = await Promise.all([getDictionary(), getLocale(), getPublicStudents()]);
  const sponsor = t.pages.sponsor;
  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.sponsor)}
        title={sponsor.title}
        intro={sponsor.intro}
        image={photos.learningGroup}
        actions={[{ href: "#children", label: t.child.listTitle, variant: "donate" }]}
      />
      <Section id="children" tone="sand">
        <SectionHeading title={t.child.listTitle} intro={t.child.listIntro} />
        {children.length > 0 ? (
          <ChildrenBrowser students={children} t={t.child} intlLocale={intlLocales[locale]} labels={{ pagination: t.pagination, noMatchTitle: t.empty.noMatchTitle, clearFilters: t.empty.clearFilters }} />
        ) : (
          <EmptyState icon={Users} title={t.empty.children.title} description={t.child.empty} />
        )}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/donate?purpose=student#give" variant="outline">{t.child.fundCta}</ButtonLink>
          <ButtonLink href="/sponsor/my" variant="ghost">{t.portal.linkCta}</ButtonLink>
        </div>
      </Section>
      <Section>
        <SectionHeading title={sponsor.stepsTitle} align="center" />
        <CardGrid>
          {sponsor.steps.map((step, index) => (
            <div key={step.title} className="h-full rounded-xl bg-sand-50 p-8">
              <span className="font-display text-5xl font-semibold text-accent-600">{index + 1}</span>
              <h3 className="mt-4 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-ink-600">{step.text}</p>
            </div>
          ))}
        </CardGrid>
        <div className="mt-12 flex flex-col items-center gap-4 text-center">
          <p className="inline-flex items-center gap-2 text-sm text-ink-600">
            <ShieldCheck className="size-4 text-brand-700" aria-hidden /> {sponsor.note}
          </p>
          <ButtonLink href="/sponsor#children" variant="donate" size="lg">
            {sponsor.cta}
          </ButtonLink>
        </div>
      </Section>
      <Section tone="sand">
        <Reveal className="mx-auto max-w-3xl text-center">
          <Quote className="mx-auto size-8 text-accent-600" aria-hidden />
          <blockquote className="mt-4 font-display text-2xl leading-snug font-semibold text-ink-900 sm:text-3xl">
            “{t.home.sponsorQuote}”
          </blockquote>
          <p className="mt-4 text-sm font-semibold tracking-wide text-ink-500 uppercase">{t.home.sponsorQuoteBy}</p>
          <ButtonLink href="/sponsor#children" variant="outline" className="mt-8">
            {t.child.listTitle}
          </ButtonLink>
        </Reveal>
      </Section>
      <CtaBand />
    </>
  );
}
