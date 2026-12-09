import { getDictionary } from "@/i18n/dictionaries";
import { FocusAreas } from "@/components/sections/focus-areas";
import { HomeHero } from "@/components/sections/home-hero";
import { ImpactStats } from "@/components/sections/impact-stats";
import { OngoingCampaigns } from "@/components/sections/ongoing-campaigns";
import { LatestNews } from "@/components/sections/latest-news";
import { PartnersStrip } from "@/components/sections/partners-strip";
import { TestimonialBand } from "@/components/sections/testimonial-band";
import { VisionBand } from "@/components/sections/vision-band";
import { WaysToGive } from "@/components/sections/ways-to-give";

export default async function HomePage() {
  const t = await getDictionary();
  return (
    <>
      <HomeHero t={t.home} />
      <ImpactStats overlap />
      <FocusAreas />
      <OngoingCampaigns tone="sand" />
      <VisionBand t={t.home} />
      <LatestNews />
      <TestimonialBand />
      <WaysToGive />
      <PartnersStrip />
    </>
  );
}
