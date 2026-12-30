import { notFound } from "next/navigation";
import { campaignFilters, type CampaignFilter } from "@/content/donations";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { CampaignsView } from "@/components/sections/campaigns-view";

/** The four menu groups under /campaigns (the plain /campaigns page lists every campaign). */
const groups = campaignFilters.filter((filter): filter is Exclude<CampaignFilter, "all"> => filter !== "all");

export function generateStaticParams() {
  return groups.map((status) => ({ status }));
}

const isGroup = (value: string): value is Exclude<CampaignFilter, "all"> => (groups as readonly string[]).includes(value);

export async function generateMetadata({ params }: PageProps<"/[region]/[lang]/campaigns/[status]">) {
  const { status } = await params;
  if (!isGroup(status)) return {};
  const t = await getDictionary();
  const copy = t.pages.campaigns.filters[status];
  return pageMetadata({ path: `/campaigns/${status}`, title: copy.title, description: copy.intro });
}

export default async function CampaignGroupPage({ params }: PageProps<"/[region]/[lang]/campaigns/[status]">) {
  const { status } = await params;
  if (!isGroup(status)) notFound();
  return <CampaignsView filter={status} />;
}
