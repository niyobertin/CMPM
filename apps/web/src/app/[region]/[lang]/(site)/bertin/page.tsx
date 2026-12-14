import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { trail } from "@/lib/trail";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { PhotoCollage } from "@/components/sections/photo-collage";

const collage = [photos.bertinSponsor, photos.bertin, photos.bertinSmile, photos.bertinFamily];

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.bertin.title, t.pages.bertin.intro);
}

/** A sponsor's testimony about Bertin (from comfortmypeople.org/bertin), told beside his photos. */
export default async function BertinPage() {
  const t = await getDictionary();
  const page = t.pages.bertin;
  return (
    <>
      <PageHero breadcrumbs={trail(t, page.title)} title={page.title} intro={page.intro} image={photos.greetingChildren} />
      <Section className="overflow-hidden">
        <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{page.eyebrow}</p>
            <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{page.heading}</h2>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-ink-600">
              {page.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <ButtonLink href="/sponsor#children" variant="donate" size="lg" className="mt-8">
              {page.cta}
            </ButtonLink>
          </Reveal>
          <PhotoCollage photos={collage} />
        </div>
      </Section>
      <CtaBand />
    </>
  );
}
