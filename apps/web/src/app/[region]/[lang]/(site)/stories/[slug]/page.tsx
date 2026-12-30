import { notFound } from "next/navigation";
import { sponsorStories, type SponsorStorySlug } from "@/content/sponsor-stories";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { StoryArticle } from "@/components/sections/story-article";
import { CtaBand } from "@/components/sections/cta-band";

export function generateStaticParams() {
  return Object.keys(sponsorStories).map((slug) => ({ slug }));
}

/** The page depends on the slug, so let this route block instead of streaming an empty shell. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[region]/[lang]/stories/[slug]">) {
  const [{ slug }, t] = await Promise.all([params, getDictionary()]);
  if (!Object.hasOwn(sponsorStories, slug)) return {};
  const story = t.pages.sponsorStories[sponsorStories[slug as SponsorStorySlug].key];
  const image = sponsorStories[slug as SponsorStorySlug].images[0].src;
  return pageMetadata({ path: `/stories/${slug}`, title: story.title, description: story.intro, image });
}

export default async function SponsorStoryPage({ params }: PageProps<"/[region]/[lang]/stories/[slug]">) {
  const [{ slug }, t] = await Promise.all([params, getDictionary()]);
  if (!Object.hasOwn(sponsorStories, slug)) notFound();
  const { key, images } = sponsorStories[slug as SponsorStorySlug];
  return (
    <>
      <StoryArticle story={t.pages.sponsorStories[key]} images={images} cta={t.home.sponsorCta} />
      <CtaBand />
    </>
  );
}
