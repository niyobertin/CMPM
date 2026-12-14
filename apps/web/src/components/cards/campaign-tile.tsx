import { CalendarDays, Megaphone, Siren } from "lucide-react";
import Image from "next/image";
import type { CampaignOption } from "@/content/donations";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/lib/fill";
import { ButtonLink } from "@/components/ui/button";
import { CampaignProgress } from "@/components/donate/campaign-card";
import { ShareLinks, type ShareLabels } from "@/components/ui/share-links";

type CampaignTileProps = { campaign: CampaignOption; t: Dictionary["donation"]; giveLabel: string; share: ShareLabels & { text: string } };

/** An ongoing campaign: photo, summary, progress, end date and a button that opens the Donate form with it chosen. */
export function CampaignTile({ campaign, t, giveLabel, share }: CampaignTileProps) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card">
      <div className="relative aspect-[16/9] bg-brand-50">
        {campaign.image ? (
          <Image src={campaign.image.src} alt={campaign.image.alt} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        ) : (
          <Megaphone aria-hidden className="absolute inset-0 m-auto size-14 text-brand-400" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        {campaign.emergency && campaign.status !== "completed" && (
          <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-500/10 px-2.5 py-1 text-xs font-bold tracking-wide text-accent-700 uppercase">
            <Siren className="size-3.5" aria-hidden /> {t.campaignEmergency}
          </p>
        )}
        <h3 className="text-lg font-bold">{campaign.title}</h3>
        {campaign.summary && <p className="line-clamp-3 text-sm leading-relaxed text-ink-600">{campaign.summary}</p>}
        <div className="mt-auto space-y-3 pt-2">
          <CampaignProgress campaign={campaign} t={t} />
          <CampaignDates campaign={campaign} t={t} />
          {campaign.status === "active" && (
            <>
              <ButtonLink href={`${campaignLink(campaign.slug)}#give`} variant="donate" className="w-full">
                {giveLabel}
              </ButtonLink>
              <ShareLinks look="icon" className="justify-center" path={campaignLink(campaign.slug)} message={fill(share.text, { title: campaign.title })} labels={share} />
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/** When it starts, ends or ended: one line that matches where the campaign stands. */
function CampaignDates({ campaign, t }: { campaign: CampaignOption; t: Dictionary["donation"] }) {
  const line =
    campaign.status === "upcoming" && campaign.startsOn
      ? fill(t.campaignStarts, { date: campaign.startsOn })
      : campaign.status === "completed"
        ? campaign.endsOn ? fill(t.campaignEnded, { date: campaign.endsOn }) : t.campaignCompleted
        : campaign.endsOn ? fill(t.campaignEnds, { date: campaign.endsOn }) : null;
  if (!line) return null;
  return (
    <p className="flex items-center gap-1.5 text-sm text-ink-500">
      <CalendarDays className="size-4" aria-hidden /> {line}
    </p>
  );
}

/** The Donate form with this campaign already chosen: the link to share. */
function campaignLink(slug: string) {
  return `/donate?purpose=campaign&campaign=${encodeURIComponent(slug)}`;
}
