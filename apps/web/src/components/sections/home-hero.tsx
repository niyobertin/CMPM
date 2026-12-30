import { Heart } from "lucide-react";
import { photos } from "@/content/photos";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/button";
import { StaggerItem } from "@/components/motion/stagger";
import { HeroSlider } from "./hero-slider";

const landscape = { width: 1280, height: 854 };
const portrait = { width: 854, height: 1280 };
const wide = { width: 1080, height: 720 };

/** Home banner: the headline slide, then slides about the outreach, the Robersons and the ministry family. */
export function HomeHero({ t }: { t: Dictionary["home"] }) {
  const { outreach, couple, family } = t.heroSlides;
  const slides = [
    { image: photos.childrenGathering, content: <SlideCopy main title={t.heroTitle} text={t.heroText} more={t.heroMore} cta={t.heroPrimary} href="/donate" /> },
    { image: photos.kidahoWaving, size: landscape, focus: "object-[center_70%]", content: <SlideCopy {...outreach} href="/programmes" /> },
    { image: photos.robersonsWalking, size: portrait, focus: "object-[center_70%]", content: <SlideCopy {...couple} href="/sponsor#children" /> },
    { image: photos.faithHall, size: wide, focus: "object-[center_30%]", content: <SlideCopy {...family} href="/donate" /> },
  ];
  return <HeroSlider slides={slides} labels={t.slider} />;
}

type SlideCopyProps = { title: string; text: string; more?: string; cta: string; href: string; main?: boolean };

/** Centred headline, line and button. The opening slide's is the page's h1; the others are smaller, to leave faces clear. */
function SlideCopy({ title, text, more, cta, href, main = false }: SlideCopyProps) {
  const Heading = main ? "h1" : "h2";
  return (
    <div className={cn("mx-auto text-center text-white text-shadow-md", main ? "max-w-4xl" : "max-w-6xl")}>
      <StaggerItem>
        <Heading className={cn("leading-tight font-semibold text-white", main ? "text-4xl sm:text-6xl lg:text-7xl" : "text-3xl sm:text-4xl lg:text-5xl")}>{title}</Heading>
      </StaggerItem>
      <StaggerItem>
        <p className={cn("mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-white/90 sm:text-xl", main ? "sm:mt-6" : "lg:max-w-3xl")}>
          {text}
          {/* The second sentence is for wide screens, where there is room for it. */}
          {more && <span className="hidden lg:inline"> {more}</span>}
        </p>
      </StaggerItem>
      <StaggerItem className={cn("mt-6 flex justify-center", main && "sm:mt-10")}>
        <ButtonLink href={href} variant="donate" size="lg">
          {href === "/donate" && <Heart className="size-5" aria-hidden />}
          {cta}
        </ButtonLink>
      </StaggerItem>
    </div>
  );
}
