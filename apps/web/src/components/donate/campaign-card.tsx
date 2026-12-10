import { CalendarDays } from "lucide-react";
import Image from "next/image";
import type { CampaignOption } from "@/content/donations";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";

type CampaignCardProps = { campaign: CampaignOption; t: Dictionary["donation"] };

/** The chosen campaign: photo, summary, money raised against the goal and the end date. */
export function CampaignCard({ campaign, t }: CampaignCardProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-ink-100 bg-sand-50">
      {campaign.image && (
        <div className="relative aspect-[16/7]">
          <Image src={campaign.image.src} alt={campaign.image.alt} fill sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
        </div>
      )}
      <div className="space-y-3 p-4">
        {campaign.summary && <p className="text-sm text-ink-700">{campaign.summary}</p>}
        <CampaignProgress campaign={campaign} t={t} />
        {campaign.endsOn && (
          <p className="flex items-center gap-1.5 text-sm text-ink-500">
            <CalendarDays className="size-4" aria-hidden /> {fill(t.campaignEnds, { date: campaign.endsOn })}
          </p>
        )}
      </div>
    </div>
  );
}

/** Money raised, with a bar and percentage when the campaign has a goal. */
export function CampaignProgress({ campaign, t }: CampaignCardProps) {
  if (campaign.percent === null) return <p className="text-sm font-semibold text-ink-900">{fill(t.campaignRaisedSoFar, { raised: campaign.raised })}</p>;
  return (
    <div>
      <div role="progressbar" aria-valuenow={campaign.percent} aria-valuemin={0} aria-valuemax={100} aria-label={t.campaign} className="h-2.5 overflow-hidden rounded-full bg-ink-100">
        <div className="h-full rounded-full bg-accent-500" style={{ width: `${campaign.percent > 0 ? Math.max(campaign.percent, 2) : 0}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between gap-2 text-sm">
        <span className="font-semibold text-ink-900">{fill(t.campaignRaised, { raised: campaign.raised, goal: campaign.goal ?? "" })}</span>
        <span className="text-ink-500 tabular-nums">{campaign.percent}%</span>
      </p>
    </div>
  );
}
