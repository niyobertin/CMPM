import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { HighlightCards } from "@/components/sections/highlight-cards";
import { HomeHero } from "@/components/sections/home-hero";
import { ImpactStats } from "@/components/sections/impact-stats";
import { OngoingCampaigns } from "@/components/sections/ongoing-campaigns";
import { JoinBanner } from "@/components/sections/join-banner";
import { MeetRobersons } from "@/components/sections/meet-robersons";
import { RecentOutreach } from "@/components/sections/recent-outreach";
import { LatestNews } from "@/components/sections/latest-news";
// import { PartnersStrip } from "@/components/sections/partners-strip";
import { SponsorSpotlight } from "@/components/sections/sponsor-spotlight";
import { StoriesSplit } from "@/components/sections/stories-split";
import { VisionBand } from "@/components/sections/vision-band";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata({ path: "", ...t.seo.home, absoluteTitle: true });
}

/** Home flow mirrors the reference: hero, highlights, the Robersons, about, impact + give, get involved, work, campaigns, stories, invitation, news, partners. */
export default async function HomePage() {
  const t = await getDictionary();
  return (
    <>
      <HomeHero t={t.home} />
      <HighlightCards t={t.home.highlights} />
      <MeetRobersons t={t.home} />
      <VisionBand t={t} />
      <ImpactStats />
      <RecentOutreach t={t.home.outreach} />
      <SponsorSpotlight t={t.home} />
      <FeaturedProjects />
      <OngoingCampaigns />
      <StoriesSplit t={t.home} moreLabel={t.common.readMore} />
      <JoinBanner t={t.home.join} />
      <LatestNews />
      {/* <PartnersStrip /> */}
    </>
  );
}
