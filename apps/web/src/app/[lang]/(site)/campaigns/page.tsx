import { Megaphone } from "lucide-react";
import { photos } from "@/content/photos";
import { getActiveCampaigns } from "@/content/donations";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { trail } from "@/lib/trail";
import { CampaignTile } from "@/components/cards/campaign-tile";
import { PagedList } from "@/components/ui/paged-list";
import { SiteEmpty } from "@/components/ui/site-empty";
import { Section } from "@/components/ui/layout";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.campaigns.title, t.pages.campaigns.intro);
}

export default async function CampaignsPage() {
  const [t, campaigns] = await Promise.all([getDictionary(), getActiveCampaigns()]);
  const page = t.pages.campaigns;
  return (
    <>
      <PageHero
        breadcrumbs={trail(t, t.nav.campaigns)}
        title={page.title}
        intro={page.intro}
        image={photos.solarCrowd}
        actions={[{ href: "/donate", label: t.nav.donate, variant: "donate" }]}
      />
      <Section tone="sand">
        {campaigns.length === 0 && <SiteEmpty icon={Megaphone} {...t.empty.campaigns} href="/donate" actionLabel={t.nav.donate} />}
        <PagedList grid={3} labels={t.pagination} tone="site">
          {campaigns.map((campaign) => (
            <CampaignTile key={campaign.slug} campaign={campaign} t={t.donation} giveLabel={page.give} share={page.share} />
          ))}
        </PagedList>
      </Section>
      <CtaBand />
    </>
  );
}
