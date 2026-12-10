import { photos } from "@/content/photos";
import type { Photo } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";
import { PhotoCollage } from "./photo-collage";

const collage: Photo[] = [photos.greetingChildren, photos.sponsorClass, photos.carryingFood, photos.missionCrowd];

/** "About us": the CMPI mission beside a staggered two-by-two photo collage. */
export function VisionBand({ t }: { t: Dictionary["home"] }) {
  return (
    <Section className="overflow-hidden">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{t.visionEyebrow}</p>
          <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{t.visionTitle}</h2>
          <p className="mt-6 text-lg leading-relaxed text-ink-600">{t.visionText}</p>
          <p className="mt-4 leading-relaxed text-ink-600">{t.visionText2}</p>
          <ButtonLink href="/about" variant="outline" className="mt-8">
            {t.visionCta}
          </ButtonLink>
        </Reveal>
        <PhotoCollage photos={collage} />
      </div>
    </Section>
  );
}
