import type { PaymentMethod } from "@cmp/shared/enums";
import type { MomoCountryStatus } from "@cmp/shared/donations/countries";
import { currencies, formatMoney, toMinor, type Currency } from "@cmp/shared/donations/config";
import { campaignFilters, campaignStatus, inCampaignFilter, type CampaignFilter, type CampaignStatus } from "@cmp/shared/campaigns";
import { pick, type LocalizedPhoto, type LocalizedText } from "@cmp/shared/localized";
import { cacheLife, cacheTag } from "next/cache";
import { getPublishedEntries } from "@/cms/store";

import { intlLocales, type Locale } from "@/i18n/config";
import { getLocale } from "@/i18n/dictionaries";
import { api, hasApi } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { toOptionalPhoto } from "./photo";
import type { Photo } from "./types";

type CampaignData = { title: LocalizedText; summary?: LocalizedText; goal?: number | null; currency?: string; startsOn?: string; endsOn?: string; emergency?: boolean; image?: LocalizedPhoto | null };
type CampaignTotal = { slug: string; currency: string; totalMinor: number };

export { campaignFilters, type CampaignFilter, type CampaignStatus };

/** A campaign as donors see it on the Donate page, with its texts already formatted for their language. */
export type CampaignOption = {
  slug: string;
  title: string;
  summary: string;
  image?: Photo;
  /** Confirmed money raised, e.g. "US$1,200.00". */
  raised: string;
  /** The goal, e.g. "US$3,000.00", when one is set. */
  goal: string | null;
  /** 0–100, when a goal is set. */
  percent: number | null;
  /** End date, formatted, when one is set. */
  endsOn: string | null;
  /** Start date, formatted, when one is set. */
  startsOn: string | null;
  /** Where it is in its life: upcoming (not started), active (open for giving) or completed (past its end date). */
  status: CampaignStatus;
  /** Flagged by staff as an emergency appeal. */
  emergency: boolean;
};

/** Payment methods the API can take right now (card always works via the existing gateway). */
export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("payment-methods");
  if (!hasApi()) return ["card"];
  return api<PaymentMethod[]>("/donations/methods").catch(() => ["card"] as PaymentMethod[]);
}

/** Which mobile money networks work in which country right now (Rwanda only until the ministry switches others on). */
export async function getMomoCountries(): Promise<MomoCountryStatus[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("payment-methods");
  if (!hasApi()) return [];
  return api<MomoCountryStatus[]>("/donations/momo-countries").catch(() => []);
}

/** Confirmed totals per campaign, refreshed every few minutes. */
async function getCampaignTotals(): Promise<CampaignTotal[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("campaign-totals");
  if (!hasApi()) return [];
  return api<CampaignTotal[]>("/donations/campaign-totals").catch(() => []);
}

function toCampaignOption(slug: string, data: CampaignData, totals: CampaignTotal[], locale: Locale, today: string): CampaignOption {
  const currency = (data.currency && data.currency in currencies ? data.currency : "USD") as Currency;
  const raisedMinor = totals.find((t) => t.slug === slug && t.currency === currency)?.totalMinor ?? 0;
  const goalMinor = data.goal ? toMinor(data.goal, currency) : null;
  const money = (minor: number) => formatMoney(minor, currency, intlLocales[locale]);
  return {
    slug,
    title: pick(data.title, locale),
    summary: pick(data.summary, locale),
    image: toOptionalPhoto(data.image, locale),
    raised: money(raisedMinor),
    goal: goalMinor ? money(goalMinor) : null,
    percent: goalMinor ? Math.min(100, Math.round((raisedMinor / goalMinor) * 100)) : null,
    endsOn: data.endsOn ? formatDate(data.endsOn, locale) : null,
    startsOn: data.startsOn ? formatDate(data.startsOn, locale) : null,
    status: campaignStatus(data, today),
    emergency: Boolean(data.emergency),
  };
}

/** Published campaigns that haven't ended, for the "Where should your gift go?" list, with their progress. */
export async function getActiveCampaigns(): Promise<CampaignOption[]> {
  const [entries, locale, today, totals] = await Promise.all([getPublishedEntries<CampaignData>("campaigns"), getLocale(), kigaliToday(), getCampaignTotals()]);
  return entries.filter(({ data }) => !data.endsOn || data.endsOn >= today).map(({ slug, data }) => toCampaignOption(slug, data, totals, locale, today));
}

/** Published campaigns for one Campaigns-menu group, newest end date first among completed ones. */
export async function getCampaigns(filter: CampaignFilter): Promise<CampaignOption[]> {
  const [entries, locale, today, totals] = await Promise.all([getPublishedEntries<CampaignData>("campaigns"), getLocale(), kigaliToday(), getCampaignTotals()]);
  const options = entries.map(({ slug, data }) => ({ option: toCampaignOption(slug, data, totals, locale, today), endsOn: data.endsOn ?? "" }));
  const wanted = options.filter(({ option }) => inCampaignFilter(filter, option.status, option.emergency));
  if (filter === "completed") wanted.sort((a, b) => b.endsOn.localeCompare(a.endsOn));
  return wanted.map(({ option }) => option);
}

async function kigaliToday(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali" }).format(new Date());
}
