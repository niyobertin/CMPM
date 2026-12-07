import Image from "next/image";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

/** "Who we are" — photo collage beside the vision statement. */
export function VisionBand({ t }: { t: Dictionary["home"] }) {
  return (
    <Section tone="sand">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-card-hover">
            <Image src={photos.newHouseFamily.src} alt={photos.newHouseFamily.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="absolute -right-4 -bottom-8 hidden w-2/5 overflow-hidden rounded-xl border-4 border-white shadow-card-hover sm:block">
            <div className="relative aspect-square">
              <Image src={photos.waterTanks.src} alt={photos.waterTanks.alt} fill sizes="20vw" className="object-cover" />
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.15}>
          <p className="mb-2 text-sm font-semibold tracking-wider text-brand-700 uppercase">{t.visionEyebrow}</p>
          <h2 className="text-3xl font-extrabold sm:text-4xl">{t.visionTitle}</h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-600">{t.visionText}</p>
          <ButtonLink href="/about" variant="outline" className="mt-8">
            {t.visionCta}
          </ButtonLink>
        </Reveal>
      </div>
    </Section>
  );
}
