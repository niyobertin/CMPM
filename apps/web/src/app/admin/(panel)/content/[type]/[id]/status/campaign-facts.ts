import { currencies, toMinor, type Currency } from "@cmp/shared/donations/config";
import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import type { AdminEntry, DonationSummary } from "@/lib/api-types";

type CampaignData = { title?: LocalizedText; goal?: number | null; currency?: string; endsOn?: string };

/** Where a campaign stands right now, worked out from its settings and its confirmed gifts. */
export type CampaignFacts = {
  title: string;
  slug: string;
  currency: Currency;
  state: "draft" | "running" | "ended";
  endsOn: string | null;
  /** Whole days until the end date (0 on the last day); null without an end date or once ended. */
  daysLeft: number | null;
  raisedMinor: number;
  goalMinor: number | null;
  percent: number | null;
  /** Confirmed gifts in other currencies: recorded, but not counted toward the goal. */
  otherCurrencies: { currency: string; totalMinor: number; count: number }[];
  gifts: number;
};

const kigaliToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali" }).format(new Date());
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

function stateOf(entry: AdminEntry, endsOn: string | null, today: string): CampaignFacts["state"] {
  if (entry.status !== "published") return "draft";
  return endsOn && endsOn < today ? "ended" : "running";
}

export function campaignFacts(entry: AdminEntry, summary: DonationSummary): CampaignFacts {
  const data = entry.data as CampaignData;
  const currency = (data.currency && data.currency in currencies ? data.currency : "RWF") as Currency;
  const endsOn = data.endsOn || null;
  const today = kigaliToday();
  const state = stateOf(entry, endsOn, today);
  const main = summary.received.find((row) => row.currency === currency);
  const raisedMinor = main?.totalMinor ?? 0;
  const goalMinor = data.goal ? toMinor(data.goal, currency) : null;
  return {
    title: primaryText(data.title) || entry.slug,
    slug: entry.slug,
    currency,
    state,
    endsOn,
    daysLeft: endsOn && state !== "ended" ? Math.max(0, daysBetween(today, endsOn)) : null,
    raisedMinor,
    goalMinor,
    percent: goalMinor ? Math.round((raisedMinor / goalMinor) * 100) : null,
    otherCurrencies: summary.received.filter((row) => row.currency !== currency),
    gifts: summary.received.reduce((sum, row) => sum + row.count, 0),
  };
}
