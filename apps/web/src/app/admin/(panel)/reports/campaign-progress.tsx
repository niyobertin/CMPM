import { currencies, toMinor, type Currency } from "@cmp/shared/donations/config";
import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import { Panel } from "@/components/admin/panel";
import { StatusBadge } from "@/components/admin/status-badge";
import type { AdminEntry, ReportRow } from "@/lib/api-types";
import { formatDate } from "@/lib/format";
import { formatGiftUsd, usdMinor } from "../donations/format";

type CampaignData = { title?: LocalizedText; goal?: number | null; currency?: string; endsOn?: string };

/** Campaign name from its web address, falling back to the address itself (e.g. for a deleted campaign). */
export function campaignNamer(campaigns: AdminEntry[]) {
  const names = new Map(campaigns.map((c) => [c.slug, primaryText((c.data as CampaignData).title) || c.slug]));
  return (slug: string | null) => (slug ? (names.get(slug) ?? slug) : "No campaign");
}

/** Every campaign with its goal and the confirmed money raised since it started (all time, in USD). */
export function CampaignProgress({ campaigns, totals }: { campaigns: AdminEntry[]; totals: ReportRow[] }) {
  return (
    <Panel title="Campaign progress (USD)" description="All confirmed gifts since each campaign started, whatever the period above. Mobile money is converted at the published rate.">
      <ul className="divide-y divide-ink-100">
        {campaigns.map((campaign) => <CampaignRow key={campaign.id} campaign={campaign} totals={totals.filter((t) => t.key === campaign.slug)} />)}
      </ul>
      {campaigns.length === 0 && <p className="py-4 text-body text-ink-500">No campaigns yet.</p>}
    </Panel>
  );
}

function CampaignRow({ campaign, totals }: { campaign: AdminEntry; totals: ReportRow[] }) {
  const data = campaign.data as CampaignData;
  const currency = (data.currency && data.currency in currencies ? data.currency : "USD") as Currency;
  const raised = totals.reduce((total, row) => total + usdMinor(Number(row.total), row.currency), 0);
  const gifts = totals.reduce((total, row) => total + Number(row.count), 0);
  const goal = data.goal ? usdMinor(toMinor(data.goal, currency), currency) : 0;
  const percent = goal ? Math.min(100, Math.round((raised / goal) * 100)) : null;

  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink-900">{primaryText(data.title) || campaign.slug}</span>
        <StatusBadge tone={campaign.status}>{campaign.status === "published" ? "Published" : "Draft"}</StatusBadge>
        {data.endsOn && <span className="text-caption text-ink-500">ends {formatDate(data.endsOn, "en")}</span>}
      </div>
      {percent !== null && (
        <div className="h-2 overflow-hidden rounded-full bg-ink-100">
          <div className="h-full rounded-full bg-accent-500" style={{ width: `${percent}%` }} />
        </div>
      )}
      <p className="flex flex-wrap justify-between gap-2 text-body">
        <span>
          <strong className="tabular-nums">{formatGiftUsd(raised, "USD")}</strong>
          {goal > 0 && <span className="text-ink-500"> of {formatGiftUsd(goal, "USD")}</span>}
          <span className="text-ink-500"> · {gifts} gifts</span>
        </span>
        {percent !== null && <span className="font-semibold tabular-nums">{percent}%</span>}
      </p>
    </li>
  );
}
