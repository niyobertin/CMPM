import { getActiveCampaigns, type CampaignOption } from "@/content/donations";
import { getProgrammes } from "@/content/programmes";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { ProgrammeCard } from "@/components/cards/programme-card";
import { ButtonLink } from "@/components/ui/button";
import type { ViewProps } from "./portal-views";

/** Fundraising campaigns with their progress, then the ministry's programmes. */
export async function ProgrammesView({ t }: ViewProps) {
  const [campaigns, programmes] = await Promise.all([getActiveCampaigns(), getProgrammes()]);
  return (
    <div className="space-y-8">
      {campaigns.length > 0 && (
        <section>
          <h2 className="mb-3 text-title font-bold">{t.portal.campaignsTitle}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {campaigns.map((campaign) => <CampaignPanel key={campaign.slug} campaign={campaign} t={t} />)}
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

function CampaignPanel({ campaign, t }: { campaign: CampaignOption; t: Dictionary }) {
  const raised = campaign.goal ? fill(t.donation.campaignRaised, { raised: campaign.raised, goal: campaign.goal }) : fill(t.donation.campaignRaisedSoFar, { raised: campaign.raised });
  return (
    <article className="flex flex-col rounded-xl border border-ink-100 bg-white p-5 shadow-xs">
      <h3 className="text-lg font-bold">{campaign.title}</h3>
      <p className="mt-1 line-clamp-3 text-sm text-ink-600">{campaign.summary}</p>
      {campaign.percent !== null && (
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={campaign.percent} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-brand-600" style={{ width: `${campaign.percent}%` }} />
        </div>
      )}
      <p className="mt-2 text-sm font-semibold tabular-nums">{raised}</p>
      <ButtonLink href={`/donate?purpose=campaign&campaign=${campaign.slug}#give`} variant="donate" className="mt-4 self-start">{t.portal.giveToCampaign}</ButtonLink>
    </article>
  );
}
