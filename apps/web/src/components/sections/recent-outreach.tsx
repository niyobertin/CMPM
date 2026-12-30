import Image from "next/image";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

/** The latest outreach: the photo across the page container, the story below it. On wide screens it is shorter, trimming only sky and grass. */
export function RecentOutreach({ t }: { t: Dictionary["home"]["outreach"] }) {
  return (
    <Section>
      <Reveal className="relative aspect-[1280/854] overflow-hidden lg:aspect-[32/15] rounded-3xl bg-ink-100">
        <Image src={photos.kidahoMattresses.src} alt={photos.kidahoMattresses.alt} fill sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover object-[center_87%]" />
      </Reveal>
      <Reveal className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-20">
        <div>
          <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{t.eyebrow}</p>
          <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{t.title}</h2>
        </div>
        <div>
          <p className="text-lg leading-relaxed text-ink-600">{t.intro}</p>
          <p className="mt-4 text-lg leading-relaxed text-ink-600">{t.gift}</p>
          <ButtonLink href="/donate" variant="donate" className="mt-6">{t.cta}</ButtonLink>
        </div>
      </Reveal>
    </Section>
  );
}
