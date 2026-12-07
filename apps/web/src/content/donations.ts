import type { PaymentMethod } from "@cmp/shared/enums";
import { pick, type LocalizedText } from "@cmp/shared/localized";
import { cacheLife, cacheTag } from "next/cache";
import { getPublishedEntries } from "@/cms/store";

import { getLocale } from "@/i18n/dictionaries";
import { api, hasApi } from "@/lib/api";

type CampaignData = { title: LocalizedText; endsOn?: string };

/** Payment methods the API can take right now (card always works via the existing gateway). */
export async function getPaymentMethods(): Promise<PaymentMethod[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("payment-methods");
  if (!hasApi()) return ["card"];
  return api<PaymentMethod[]>("/donations/methods").catch(() => ["card"] as PaymentMethod[]);
}

/** Published campaigns that haven't ended, for the "Where should your gift go?" list. */
export async function getActiveCampaigns(): Promise<{ slug: string; title: string }[]> {
  const [entries, locale, today] = await Promise.all([getPublishedEntries<CampaignData>("campaigns"), getLocale(), kigaliToday()]);
  return entries.filter(({ data }) => !data.endsOn || data.endsOn >= today).map(({ slug, data }) => ({ slug, title: pick(data.title, locale) }));
}

async function kigaliToday(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Kigali" }).format(new Date());
}
