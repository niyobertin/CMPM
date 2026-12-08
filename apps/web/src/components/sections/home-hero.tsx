import { ArrowRight, Heart } from "lucide-react";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/layout";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { HeroOverlay } from "./hero-backdrop";
import { HeroSlideshow, type HeroSlide } from "./hero-slideshow";

type HomeT = Dictionary["home"];

/** Full-height home banner: looping photos of the ministry's work, staggered headline and calls to action. */
export function HomeHero({ t }: { t: HomeT }) {
  const labels = { region: t.heroSlidesLabel, pause: t.heroPause, play: t.heroPlay };
  return (
    <section className="relative isolate flex min-h-[78vh] items-center overflow-hidden bg-black">
      {/* Edge matches the impact-stats band (sand-100) that overlaps the hero. */}
      <HeroOverlay edgeColorClass="text-sand-100" />
      <Container className="pt-24 pb-32">
        <div className="max-w-2xl">
          <HeroSlideshow slides={heroSlides(t)} labels={labels}>
            <HeroText t={t} />
          </HeroSlideshow>
        </div>
      </Container>
    </section>
  );
}

/** Photos from the ministry's latest outreach day, each with a caption saying what it shows. */
function heroSlides(t: HomeT): HeroSlide[] {
  return [
    { photo: photos.flourDistributionCrowd, caption: t.heroSlides.distribution },
    { photo: photos.flourHandout, caption: t.heroSlides.handout },
    { photo: photos.mothersWithFlour, caption: t.heroSlides.mothers },
    { photo: photos.communityCelebration, caption: t.heroSlides.celebration },
    { photo: photos.villageVisit, caption: t.heroSlides.visit },
  ];
}

function HeroText({ t }: { t: HomeT }) {
  return (
    <Stagger onMount className="text-white">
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
  );
}
