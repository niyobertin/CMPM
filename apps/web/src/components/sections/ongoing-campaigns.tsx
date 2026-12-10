import { getActiveCampaigns } from "@/content/donations";
import { getDictionary } from "@/i18n/dictionaries";
import { CampaignTile } from "@/components/cards/campaign-tile";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";

const shown = 3;

/** The newest ongoing campaigns with a link to all of them; nothing renders when none is running. */
export async function OngoingCampaigns({ tone }: { tone?: "sand" }) {
  const [t, campaigns] = await Promise.all([getDictionary(), getActiveCampaigns()]);
  if (campaigns.length === 0) return null;
  const page = t.pages.campaigns;
  return (
    <Section tone={tone}>
      <SectionHeading title={page.sectionTitle} intro={page.intro} action={{ href: "/campaigns", label: t.common.viewAll }} />
      <CardGrid>
        {campaigns.slice(0, shown).map((campaign) => (
          <CampaignTile key={campaign.slug} campaign={campaign} t={t.donation} giveLabel={page.give} share={page.share} />
        ))}
      </CardGrid>
    </Section>
  );
}
