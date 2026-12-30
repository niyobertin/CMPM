import Image from "next/image";
import { photos } from "@/content/photos";
import type { Photo } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

/** Pastor Walt and Mama Britt: on wide screens the walking photo stretches to exactly the height of the text column. */
export function MeetRobersons({ t }: { t: Dictionary["home"] }) {
  const copy = t.robersons;
  return (
    <Section className="overflow-hidden">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal className="relative aspect-[4/5] overflow-hidden lg:aspect-auto rounded-3xl shadow-card-hover">
          <Image src={photos.robersonsWalking.src} alt={photos.robersonsWalking.alt} fill sizes="(min-width: 1024px) 548px, 100vw" className="object-cover object-[center_90%]" />
        </Reveal>
        <Reveal delay={0.1}>
          <p className="mb-2 text-xs font-semibold tracking-widest text-ink-900 uppercase">{copy.eyebrow}</p>
          <h2 className="text-3xl leading-tight font-semibold sm:text-4xl">{copy.title}</h2>
          <p className="mt-4 leading-relaxed text-ink-600">{copy.intro}</p>
          <p className="mt-3 leading-relaxed text-ink-600">{copy.today}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/sponsor#children" variant="donate">{t.sponsorCta}</ButtonLink>
            <ButtonLink href="/contact" variant="outline">{copy.contact}</ButtonLink>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-5">
            <Portrait image={photos.pastorWalt} name={copy.waltName} caption={copy.waltCaption} />
            <Portrait image={photos.mamaBritt} focus="object-[center_32%]" name={copy.brittName} caption={copy.brittCaption} />
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

type PortraitProps = { image: Photo; focus?: string; name: string; caption: string };

function Portrait({ image, focus, name, caption }: PortraitProps) {
  return (
    <figure>
      <div className="relative aspect-[2/1] overflow-hidden rounded-2xl bg-ink-100">
        <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1024px) 264px, 50vw" className={cn("object-cover", focus)} />
      </div>
      <figcaption className="mt-2 text-sm text-ink-600">
        <span className="block text-base font-semibold text-ink-900">{name}</span>
        {caption}
      </figcaption>
    </figure>
  );
}
