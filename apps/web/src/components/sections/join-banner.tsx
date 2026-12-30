import Image from "next/image";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

/** Closing invitation to sponsor: words on navy, with Pastor Walt and Mama Britt filling the right side. */
export function JoinBanner({ t }: { t: Dictionary["home"]["join"] }) {
  return (
    <section className="pb-16 sm:pb-24">
      <Container>
        <Reveal className="grid overflow-hidden rounded-2xl bg-brand-700 text-white md:h-[21.25rem] md:grid-cols-[1.44fr_1fr]">
          <div className="self-center p-7 sm:p-11">
            <h2 className="max-w-xl text-3xl leading-tight font-semibold text-white lg:text-[2.625rem]">{t.title}</h2>
            <p className="mt-4 text-lg text-brand-50">{t.text}</p>
            <ButtonLink href="/sponsor#children" variant="donate" size="lg" className="mt-7">
              {t.cta}
            </ButtonLink>
          </div>
          {/* The upright photo is framed on the couple: sky and feet fall outside this wide box. */}
          <div className="relative aspect-[4/3] md:aspect-auto">
            <Image src={photos.robersonsWalking.src} alt="" fill sizes="(min-width: 768px) 500px, 100vw" className="object-cover object-[center_72%]" />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
