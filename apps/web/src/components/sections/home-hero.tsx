import { Heart } from "lucide-react";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { HeroBackdrop } from "./hero-backdrop";

/** Full-height home banner under the floating header: slow photo zoom, centred headline staggered in. */
export function HomeHero({ t }: { t: Dictionary["home"] }) {
  return (
    <section data-hero className="relative isolate -mt-20 flex min-h-screen items-center overflow-hidden bg-brand-950">
      <HeroBackdrop image={photos.childrenGathering} decorative={false} />
      {/* Bottom padding leaves room for the highlight cards that overlap the hero. */}
      <Container className="pt-40 pb-48 sm:pb-56">
        <Stagger onMount className="mx-auto max-w-4xl text-center text-white text-shadow-md">
          <StaggerItem>
            <h1 className="text-5xl leading-tight font-semibold text-white sm:text-6xl lg:text-7xl">{t.heroTitle}</h1>
          </StaggerItem>
          <StaggerItem>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl">{t.heroText}</p>
          </StaggerItem>
          <StaggerItem className="mt-10 flex justify-center">
            <ButtonLink href="/donate" variant="donate" size="lg">
              <Heart className="size-5" aria-hidden />
              {t.heroPrimary}
            </ButtonLink>
          </StaggerItem>
        </Stagger>
      </Container>
    </section>
  );
}
