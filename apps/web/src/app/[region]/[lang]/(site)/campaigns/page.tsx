import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { CampaignsView } from "@/components/sections/campaigns-view";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.campaigns.filters.all.title, t.pages.campaigns.filters.all.intro);
}

export default function CampaignsPage() {
  return <CampaignsView filter="all" />;
}
