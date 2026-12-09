import { CalendarClock, ExternalLink, HandCoins, Hourglass, Pencil, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePermission } from "@/auth/guard";
import { getEntry } from "@/cms/admin-store";
import { getDonationSummary, listDonations } from "@/cms/giving-store";
import { siteConfig } from "@/config/site";
import { LinkBox } from "@/components/admin/link-box";
import { PageHeader } from "@/components/admin/page-header";
import { Panel } from "@/components/admin/panel";
import { StatCard, StatGrid } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/admin/status-badge";
import { buttonStyles } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { campaignFacts, type CampaignFacts } from "./campaign-facts";
import { GoalPanel } from "./goal-panel";
import { LatestGifts } from "./latest-gifts";

type Props = { params: Promise<{ type: string; id: string }> };

const siteBase = process.env.NODE_ENV === "production" ? siteConfig.url : "http://localhost:3000";
const stateLabels = { draft: "Draft: not on the website", running: "Running", ended: "Ended" } as const;
const stateTones = { draft: "draft", running: "published", ended: "closed" } as const;

export const metadata = { title: "Campaign status" };

export default async function CampaignStatusPage({ params }: Props) {
  const { type, id } = await params;
  if (type !== "campaigns") notFound();
  await requirePermission("donations:read");
  const entry = await getEntry("campaigns", id);
  if (!entry) notFound();
  const filter = `?campaign=${encodeURIComponent(entry.slug)}`;
  const [summary, latest] = await Promise.all([getDonationSummary(filter), listDonations(`${filter}&pageSize=10`)]);
  const facts = campaignFacts(entry, summary);

  return (
    <>
      <PageHeader title={facts.title} eyebrow={<StatusBadge tone={stateTones[facts.state]}>{stateLabels[facts.state]}</StatusBadge>} actions={<HeaderActions id={id} />} />
      <div className="space-y-6">
        <GoalPanel facts={facts} />
        <StatGrid>
          <StatCard icon={HandCoins} label="Confirmed gifts" value={facts.gifts} href={`/admin/donations${filter}&status=succeeded`} />
          <StatCard icon={Users} label="Donors" value={summary.donors} tone="sky" />
          <StatCard icon={CalendarClock} label="Time left" value={timeLeft(facts)} hint={facts.endsOn ? `Ends ${formatDate(facts.endsOn, "en")}` : undefined} tone="accent" />
          <StatCard icon={Hourglass} label="Waiting for payment" value={summary.pending} hint={`${summary.failed} failed or cancelled`} tone="ink" href={`/admin/donations${filter}&status=pending`} />
        </StatGrid>
        <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
          <LatestGifts donations={latest} allHref={`/admin/donations${filter}`} />
          <SharePanel facts={facts} />
        </div>
      </div>
    </>
  );
}

function HeaderActions({ id }: { id: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Link href={`/admin/content/campaigns/${id}`} className={buttonStyles({ variant: "outline", size: "sm" })}><Pencil className="size-4" aria-hidden /> Edit</Link>
      <a href="/en/campaigns" target="_blank" className={buttonStyles({ variant: "ghost", size: "sm" })}><ExternalLink className="size-4" aria-hidden /> View on site</a>
    </div>
  );
}

function SharePanel({ facts }: { facts: CampaignFacts }) {
  const url = `${siteBase}/en/donate?purpose=campaign&campaign=${encodeURIComponent(facts.slug)}`;
  return (
    <Panel title="Share link" description="Opens the Donate form with this campaign already chosen.">
      {facts.state === "running" ? (
        <LinkBox url={url} message={`Help us reach our goal for “${facts.title}”:`} subject={facts.title} />
      ) : (
        <p className="text-body text-ink-500">{facts.state === "draft" ? "Publish the campaign to share it." : "This campaign has ended, so donors can no longer choose it."}</p>
      )}
    </Panel>
  );
}

function timeLeft(facts: CampaignFacts): string {
  if (facts.state === "ended") return "Ended";
  if (facts.daysLeft === null) return "No end date";
  if (facts.daysLeft === 0) return "Last day";
  return facts.daysLeft === 1 ? "1 day" : `${facts.daysLeft} days`;
}
