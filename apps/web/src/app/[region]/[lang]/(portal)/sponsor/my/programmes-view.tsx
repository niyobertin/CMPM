import { getActiveCampaigns } from "@/content/donations";
import { getRegionalProgrammes } from "@/content/programmes";
import { ProgrammeCard } from "@/components/cards/programme-card";
import { CampaignTile } from "@/components/cards/campaign-tile";
import type { ViewProps } from "./portal-views";

/** Fundraising campaigns with their progress, then the ministry's programmes. */
export async function ProgrammesView({ t }: ViewProps) {
  const [campaigns, programmes] = await Promise.all([getActiveCampaigns(), getRegionalProgrammes()]);
  return (
    <div className="space-y-8">
      {campaigns.length > 0 && (
        <section>
          <h2 className="mb-3 text-title font-bold">{t.portal.campaignsTitle}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {campaigns.map((campaign) => <CampaignTile key={campaign.slug} campaign={campaign} t={t.donation} giveLabel={t.portal.giveToCampaign} share={t.pages.campaigns.share} />)}
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-3 text-title font-bold">{t.portal.programmesTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {programmes.map((programme) => (
            <ProgrammeCard key={programme.slug} programme={programme} moreLabel={t.common.learnMore} statusLabel={t.pages.work[programme.status]} />
          ))}
        </div>
      </section>
    </div>
  );
}
