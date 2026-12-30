import { Heart, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { slugParams } from "@/lib/static-params";
import { getCategoryLinks, getProgramme, getProgrammeSlugs, getRegionalProgrammes } from "@/content/programmes";
import { categoryHref, type CategoryLink } from "@/config/navigation";
import type { Programme } from "@/content/types";
import { LocalizedLink } from "@/components/ui/localized-link";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { ProgrammeCard } from "@/components/cards/programme-card";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateStaticParams() {
  return slugParams(await getProgrammeSlugs());
}

/** The whole page depends on the slug, so let this route block instead of streaming an empty shell. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[region]/[lang]/programmes/[slug]">) {
  const programme = await getProgramme((await params).slug);
  return programme ? pageMetadata({ path: `/programmes/${programme.slug}`, title: programme.title, description: programme.summary, image: programme.image.src }) : {};
}

export default async function ProgrammePage({ params }: PageProps<"/[region]/[lang]/programmes/[slug]">) {
  const { slug } = await params;
  const [t, programme, all, categories] = await Promise.all([getDictionary(), getProgramme(slug), getRegionalProgrammes(), getCategoryLinks()]);
  if (!programme) notFound();
  const category = categories.find((item) => item.slug === programme.category);
  const others = all.filter((item) => item.slug !== slug).slice(0, 3);
  const galleryPhotos = programme.gallery.map((photo) => ({ ...photo, tag: programme.focus }));

  return (
    <>
      <PageHero breadcrumbs={trail(t, programme.title, { href: "/programmes", label: t.nav.work })} eyebrow={t.focus[programme.focus].title} title={programme.title} intro={programme.summary} image={programme.image} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-3">
          <Reveal className="lg:col-span-2">
            <div className="rich-text text-lg leading-relaxed text-ink-700" dangerouslySetInnerHTML={{ __html: programme.bodyHtml }} />
          </Reveal>
          <Reveal delay={0.1}>
            <ProgrammeFacts programme={programme} t={t} category={category} />
          </Reveal>
        </div>
      </Section>
      <Section tone="sand">
        <SectionHeading title={t.pages.work.fromTheField} />
        <GalleryGrid photos={galleryPhotos} lightboxLabels={t.pages.gallery} pagination={t.pagination} />
      </Section>
      <Section>
        <SectionHeading title={t.pages.work.otherProjects} />
        <CardGrid>
          {others.map((item) => (
            <ProgrammeCard key={item.slug} programme={item} moreLabel={t.common.learnMore} statusLabel={t.pages.work[item.status]} />
          ))}
        </CardGrid>
      </Section>
      <CtaBand />
    </>
  );
}

function ProgrammeFacts({ programme, t, category }: { programme: Programme; t: Dictionary; category?: CategoryLink }) {
  return (
    <aside className="sticky top-28 space-y-5 rounded-2xl border border-ink-100 bg-sand-50 p-6">
      <div className="flex flex-wrap gap-2">
        <Badge>{t.pages.work[programme.status]}</Badge>
        {category && (
          <LocalizedLink href={categoryHref(category.slug)} className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50">
            {category.label}
          </LocalizedLink>
        )}
      </div>
      <div className="flex gap-3">
        <MapPin className="mt-0.5 size-5 text-brand-700" aria-hidden />
        <div>
          <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">{t.common.location}</p>
          <p className="font-semibold text-ink-900">{programme.location}</p>
        </div>
      </div>
      <ButtonLink href={`/donate?project=${programme.slug}`} variant="donate" className="w-full">
        <Heart className="size-4" aria-hidden /> {t.common.supportProject}
      </ButtonLink>
    </aside>
  );
}
