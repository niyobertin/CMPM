import { Megaphone } from "lucide-react";
import { photos } from "@/content/photos";
import { getCampaigns, type CampaignFilter } from "@/content/donations";
import { getDictionary } from "@/i18n/dictionaries";
import { trail } from "@/lib/trail";
import { CampaignTile } from "@/components/cards/campaign-tile";
import { PagedList } from "@/components/ui/paged-list";
import { SiteEmpty } from "@/components/ui/site-empty";
import { Section } from "@/components/ui/layout";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

/** The Campaigns page for one menu group (all, active, upcoming, completed or emergency), from the published campaign records. */
export async function CampaignsView({ filter }: { filter: CampaignFilter }) {
  const [t, campaigns] = await Promise.all([getDictionary(), getCampaigns(filter)]);
  const page = t.pages.campaigns;
  const copy = page.filters[filter];
  // Emergency appeals fall back to the existing emergency-relief gift; every other empty list to a general gift.
  const donateHref = filter === "emergency" ? "/donate?purpose=emergency#give" : "/donate";
  return (
    <>
      <PageHero
        breadcrumbs={trail(t, t.nav.campaigns)}
        title={copy.title}
        intro={copy.intro}
        image={photos.solarCrowd}
        actions={[{ href: "/donate", label: t.nav.donate, variant: "donate" }]}
      />
      <Section tone="sand">
        {campaigns.length === 0 && <SiteEmpty icon={Megaphone} {...copy.empty} href={donateHref} actionLabel={t.nav.donate} />}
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
