import { ArrowRight, Heart } from "lucide-react";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { HeroBackdrop } from "./hero-backdrop";

/** Full-height home banner: slow photo zoom, staggered headline and calls to action. */
export function HomeHero({ t }: { t: Dictionary["home"] }) {
  return (
    <section className="relative isolate flex min-h-[78vh] items-center overflow-hidden bg-black">
      {/* Edge matches the impact-stats band (sand-100) that overlaps the hero. */}
      <HeroBackdrop image={photos.childrenGathering} edgeColorClass="text-sand-100" decorative={false} />
      <Container className="pt-24 pb-32">
        <Stagger onMount className="max-w-2xl text-white">
          <StaggerItem>
            <p className="mb-4 inline-flex rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold backdrop-blur-sm">
              {t.heroEyebrow}
            </p>
          </StaggerItem>
          <StaggerItem>
            <h1 className="text-4xl leading-tight font-extrabold text-white sm:text-6xl lg:text-7xl">{t.heroTitle}</h1>
          </StaggerItem>
          <StaggerItem>
            <p className="mt-6 max-w-xl text-lg text-ink-100 sm:text-xl">{t.heroText}</p>
          </StaggerItem>
          <StaggerItem className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/donate" variant="donate" size="lg">
              <Heart className="size-5" aria-hidden />
              {t.heroPrimary}
            </ButtonLink>
            <ButtonLink href="/programmes" variant="light" size="lg">
              {t.heroSecondary}
              <ArrowRight className="size-5" aria-hidden />
            </ButtonLink>
          </StaggerItem>
        </Stagger>
      </Container>
    </section>
  );
}
