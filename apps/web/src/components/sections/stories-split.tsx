import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { photos } from "@/content/photos";
import type { Photo } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { LocalizedLink } from "@/components/ui/localized-link";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

type StoryKey = keyof Dictionary["home"]["stories"];

const stories: { key: StoryKey; image: Photo; href: string }[] = [
  { key: "bertin", image: photos.bertinSmile, href: "/bertin" },
  { key: "marie", image: photos.childrenPlaying, href: "/testimonials" },
  { key: "twins", image: photos.brittTwinsSeated, href: "/stories/two-little-lives" },
  { key: "britt", image: photos.brittTwinsStanding, href: "/stories/why-mama-britt-sponsors" },
];

/** "Changed lives": sponsor stories side by side, each on its own: one across on phones, two on tablets, four on desktops. */
export function StoriesSplit({ t, moreLabel }: { t: Dictionary["home"]; moreLabel: string }) {
  return (
    <Section className="border-t border-ink-100">
      <SectionHeading title={t.storiesTitle} intro={t.storiesIntro} align="center" />
      <Stagger className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
        {stories.map(({ key, image, href }) => (
          <StaggerItem key={key}>
            <LocalizedLink href={href} className="group flex h-full flex-col">
              {/* One square frame for every photo. Cropping leans upward so the upright ones keep every face. */}
              <div className="relative aspect-square overflow-hidden rounded-2xl bg-ink-100">
                <Image src={image.src} alt={image.alt} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover object-[center_30%] transition-transform duration-500 group-hover:scale-105" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{t.stories[key].title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{t.stories[key].text}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-ink-900">
                {moreLabel}
                <ArrowRight className="size-4 text-brand-600 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </LocalizedLink>
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}
