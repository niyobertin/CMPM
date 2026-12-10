import { getDictionary } from "@/i18n/dictionaries";
import { FocusAreas } from "@/components/sections/focus-areas";
import { HighlightCards } from "@/components/sections/highlight-cards";
import { HomeHero } from "@/components/sections/home-hero";
import { ImpactStats } from "@/components/sections/impact-stats";
import { LatestNews } from "@/components/sections/latest-news";
import { PartnersStrip } from "@/components/sections/partners-strip";
import { SponsorSpotlight } from "@/components/sections/sponsor-spotlight";
import { StoriesSplit } from "@/components/sections/stories-split";
import { VisionBand } from "@/components/sections/vision-band";

/** Home flow mirrors the reference: hero, highlights, about, impact + give, get involved, work, stories, news, partners. */
export default async function HomePage() {
  const t = await getDictionary();
  return (
    <>
      <HomeHero t={t.home} />
      <HighlightCards t={t.home.highlights} />
      <VisionBand t={t.home} />
      <ImpactStats />
      <SponsorSpotlight t={t.home} />
      <FocusAreas t={t.focus} moreLabel={t.common.learnMore} />
      <StoriesSplit t={t.home} moreLabel={t.common.readMore} />
      <LatestNews />
      <PartnersStrip />
    </>
  );
}
