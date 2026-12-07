import Image from "next/image";
import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

/** Closing call to action used at the bottom of inner pages. */
export async function CtaBand() {
  const t = await getDictionary();
  return (
    <section className="relative isolate overflow-hidden bg-brand-800 py-20">
      <Image src={photos.crowdCelebrating.src} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-20" />
      <Container>
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">{t.cta.title}</h2>
          <p className="mt-4 text-lg text-brand-50">{t.cta.text}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/donate" variant="donate" size="lg">
              {t.cta.primary}
            </ButtonLink>
            <ButtonLink href="/contact" variant="light" size="lg">
              {t.cta.secondary}
            </ButtonLink>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
