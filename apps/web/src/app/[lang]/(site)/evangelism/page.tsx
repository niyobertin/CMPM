import Image from "next/image";
import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { trail } from "@/lib/trail";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { PhotoCollage } from "@/components/sections/photo-collage";

const collage = [photos.shoesGift, photos.foodDelivery, photos.newSandals, photos.outreachMothers];
const gallery = [photos.carryingFood, photos.foodGift, photos.sisterCarrying, photos.foodJoy, photos.motherAndBaby, photos.outreachTeam];

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.evangelism.title, t.pages.evangelism.intro);
}

/** Evangelism outreaches (from comfortmypeople.org/evangelism): why we go, then photos from the villages. */
export default async function EvangelismPage() {
  const t = await getDictionary();
  const page = t.pages.evangelism;
  return (
    <>
      <PageHero breadcrumbs={trail(t, page.title)} title={page.title} intro={page.intro} image={photos.carryingFood} actions={[{ href: "/donate", label: t.nav.donate, variant: "donate" }]} />
      <Section className="overflow-hidden">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{page.eyebrow}</p>
            <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{page.heading}</h2>
            <p className="mt-6 text-lg leading-relaxed text-ink-600">{page.text}</p>
            <p className="mt-4 leading-relaxed text-ink-600">{page.text2}</p>
            <p className="mt-8 border-l-2 border-accent-500 pl-5 font-display text-lg font-semibold text-ink-900">
              {t.home.scriptureText}
              <span className="mt-1 block text-xs tracking-widest text-ink-500 uppercase">{t.home.scriptureRef}</span>
            </p>
          </Reveal>
          <PhotoCollage photos={collage} />
        </div>
      </Section>
      <Section tone="white">
        <SectionHeading title={page.galleryTitle} align="center" />
        <Stagger className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {gallery.map((photo) => (
            <StaggerItem key={photo.src} className="relative aspect-4/3 overflow-hidden rounded-2xl">
              <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 33vw, 50vw" className="object-cover transition-transform duration-500 hover:scale-105" />
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
      <CtaBand />
    </>
  );
}
