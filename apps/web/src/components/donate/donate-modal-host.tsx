import { getActiveCampaigns, getMomoCountries, getPaymentMethods } from "@/content/donations";
import { getDictionary } from "@/i18n/dictionaries";
import { DonateModal } from "./donate-modal";

/** Loads what the site-wide donate dialog needs; rendered once in the public layout. */
export async function DonateModalHost() {
  const [t, methods, campaigns, countries] = await Promise.all([getDictionary(), getPaymentMethods(), getActiveCampaigns(), getMomoCountries()]);
  return <DonateModal t={t.donation} gift={t.gift} methods={methods} countries={countries} campaigns={campaigns} />;
}
