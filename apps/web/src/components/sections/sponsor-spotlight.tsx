import Image from "next/image";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

/** "Get involved": photo on the left, the $35-a-month sponsorship story and a sponsor's words on the right. */
export function SponsorSpotlight({ t }: { t: Dictionary["home"] }) {
  return (
    <Section className="overflow-hidden">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal className="relative aspect-square overflow-hidden rounded-3xl shadow-card-hover">
          <Image src={photos.sponsorVisit.src} alt={photos.sponsorVisit.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{t.sponsorEyebrow}</p>
          <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{t.sponsorTitle}</h2>
          <p className="mt-6 text-lg leading-relaxed text-ink-600">{t.sponsorText}</p>
          <blockquote className="mt-6 border-l-2 border-accent-500 pl-5">
            <p className="text-lg leading-relaxed text-ink-800 italic">“{t.sponsorQuote}”</p>
            <footer className="mt-2 text-sm font-semibold text-ink-500">{t.sponsorQuoteBy}</footer>
          </blockquote>
          <ButtonLink href="/sponsor#children" variant="outline" className="mt-8">
            {t.sponsorCta}
          </ButtonLink>
        </Reveal>
      </div>
    </Section>
  );
}
