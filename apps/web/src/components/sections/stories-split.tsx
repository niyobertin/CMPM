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
];

/** "Changed lives": two sponsor stories side by side in one bordered card, as in the reference. */
export function StoriesSplit({ t, moreLabel }: { t: Dictionary["home"]; moreLabel: string }) {
  return (
    <Section className="border-t border-ink-100">
      <SectionHeading title={t.storiesTitle} intro={t.storiesIntro} align="center" />
      <Stagger className="grid gap-px overflow-hidden rounded-3xl border border-ink-100 bg-ink-100 md:grid-cols-2">
        {stories.map(({ key, image, href }) => (
          <StaggerItem key={key} className="bg-white">
            <LocalizedLink href={href} className="group flex h-full flex-col p-6 sm:p-8">
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink-100">
                <Image src={image.src} alt={image.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <h3 className="mt-6 text-2xl font-semibold">{t.stories[key].title}</h3>
              <p className="mt-3 leading-relaxed text-ink-600">{t.stories[key].text}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-6 font-semibold text-ink-900">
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
