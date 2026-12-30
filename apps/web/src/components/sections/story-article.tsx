import Image from "next/image";
import type { Photo } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";

type Story = Dictionary["pages"]["sponsorStories"]["twins"];
type StoryArticleProps = { story: Story; images: readonly Photo[]; cta: string };

/** A long read: the headings and text in one column, with upright photos shown whole beside them. */
export function StoryArticle({ story, images, cta }: StoryArticleProps) {
  return (
    <Section>
      <Reveal className="mx-auto max-w-3xl text-center">
        <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{story.eyebrow}</p>
        <h1 className="text-4xl leading-tight font-semibold sm:text-5xl">{story.title}</h1>
        <p className="mt-4 text-xl leading-relaxed text-ink-600">{story.intro}</p>
      </Reveal>
      <div className="mt-12 grid items-start gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div className="mx-auto grid w-full max-w-md gap-6">
          {images.map((image) => (
            <Image key={image.src} src={image.src} alt={image.alt} width={854} height={1280} sizes="(min-width: 640px) 448px, 100vw" className="h-auto w-full rounded-3xl" />
          ))}
        </div>
        <div>
          {story.sections.map((section) => (
            <Reveal key={section.heading} className="mb-10">
              <h2 className="text-2xl font-semibold sm:text-3xl">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-4 text-lg leading-relaxed text-ink-600">{paragraph}</p>
              ))}
            </Reveal>
          ))}
          <ButtonLink href="/sponsor#children" variant="donate" size="lg">
            {cta}
          </ButtonLink>
        </div>
      </div>
    </Section>
  );
}
