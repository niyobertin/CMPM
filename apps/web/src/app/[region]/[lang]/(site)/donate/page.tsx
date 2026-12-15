import { GraduationCap, HeartHandshake, LifeBuoy, Package, ShieldCheck, Sparkles } from "lucide-react";
import { Suspense } from "react";
import { photos } from "@/content/photos";
import { getActiveCampaigns, getMomoCountries, getPaymentMethods } from "@/content/donations";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { DonationWizard } from "@/components/donate/donation-wizard";
import { GiftForm } from "@/components/donate/gift-form";
import { IconBadge } from "@/components/ui/icon-badge";
import { Section } from "@/components/ui/layout";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

const purposeIcons = { general: Sparkles, student: GraduationCap, project: HeartHandshake, emergency: LifeBuoy };

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.donate.title, t.pages.donate.intro);
}

export default async function DonatePage() {
  const [t, methods, campaigns, countries] = await Promise.all([getDictionary(), getPaymentMethods(), getActiveCampaigns(), getMomoCountries()]);
  const donate = t.pages.donate;

  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.donate)} title={donate.title} intro={donate.intro} image={photos.flourHandout2} compact />
      <Section id="give">
        <div className="grid gap-10 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <h2 className="text-3xl font-semibold">{t.donation.formTitle}</h2>
            <p className="mt-2 mb-6 text-lg text-ink-600">{t.donation.formIntro}</p>
            {/* The wizard reads ?purpose= and ?frequency= from the link that opened the page. */}
            <Suspense>
              <DonationWizard t={t.donation} methods={methods} countries={countries} campaigns={campaigns} />
            </Suspense>
          </div>
          <PurposeList t={t} />
        </div>
      </Section>
      <Section id="in-kind" tone="sand">
        <div className="mx-auto max-w-3xl">
          <div className="mb-6 flex flex-col items-center gap-4 text-center">
            <IconBadge icon={Package} className="size-16" />
            <h2 className="text-3xl font-semibold">{t.gift.title}</h2>
            <p className="text-lg text-ink-600">{t.gift.intro}</p>
          </div>
          <GiftForm t={t.gift} labels={t.donation} />
        </div>
      </Section>
    </>
  );
}

type PurposeListProps = { t: Awaited<ReturnType<typeof getDictionary>> };

/** What each kind of gift does, beside the form. */
function PurposeList({ t }: PurposeListProps) {
  const purposes = Object.entries(t.pages.donate.purposes) as [keyof typeof purposeIcons, { title: string; text: string }][];
  return (
    <aside className="space-y-4 lg:col-span-2">
      <h2 className="text-xl font-semibold">{t.pages.donate.purposeTitle}</h2>
      <ul className="space-y-3">
        {purposes.map(([key, purpose]) => (
          <li key={key} className="flex gap-4 rounded-xl border border-ink-100 bg-white p-4">
            <IconBadge icon={purposeIcons[key]} tone="accent" />
            <div>
              <h3 className="font-bold">{purpose.title}</h3>
              <p className="text-sm text-ink-600">{purpose.text}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-2 rounded-xl bg-sky-50 p-4 text-sm text-ink-700">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden /> {t.donation.secureNote}
      </p>
    </aside>
  );
}
