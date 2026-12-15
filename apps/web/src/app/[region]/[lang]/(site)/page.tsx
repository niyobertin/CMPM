import { getDictionary } from "@/i18n/dictionaries";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { HighlightCards } from "@/components/sections/highlight-cards";
import { HomeHero } from "@/components/sections/home-hero";
import { ImpactStats } from "@/components/sections/impact-stats";
import { OngoingCampaigns } from "@/components/sections/ongoing-campaigns";
import { LatestNews } from "@/components/sections/latest-news";
// import { PartnersStrip } from "@/components/sections/partners-strip";
import { SponsorSpotlight } from "@/components/sections/sponsor-spotlight";
import { StoriesSplit } from "@/components/sections/stories-split";
import { VisionBand } from "@/components/sections/vision-band";

/** Home flow mirrors the reference: hero, highlights, about, impact + give, get involved, work, campaigns, stories, news, partners. */
export default async function HomePage() {
  const t = await getDictionary();
  return (
    <>
      <HomeHero t={t.home} />
      <HighlightCards t={t.home.highlights} />
      <VisionBand t={t} />
      <ImpactStats />
      <SponsorSpotlight t={t.home} />
      <FeaturedProjects />
      <OngoingCampaigns />
      <StoriesSplit t={t.home} moreLabel={t.common.readMore} />
      <LatestNews />
      {/* <PartnersStrip /> */}
    </>
  );
}
