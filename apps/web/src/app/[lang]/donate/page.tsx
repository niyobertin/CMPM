import { CreditCard, GraduationCap, HeartHandshake, LifeBuoy, Package, Smartphone, Sparkles } from "lucide-react";
import { getSettings } from "@/cms/store";
import { photos } from "@/content/photos";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { CardGrid } from "@/components/ui/card-grid";
import { IconBadge } from "@/components/ui/icon-badge";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { PageHero } from "@/components/sections/page-hero";

const purposeIcons = { general: Sparkles, student: GraduationCap, project: HeartHandshake, emergency: LifeBuoy };

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.donate.title, t.pages.donate.intro);
}

// TODO(donations): replace the method cards with the 3-step donation wizard (blueprint D1–D3).
export default async function DonatePage() {
  const [t, giving] = await Promise.all([getDictionary(), getSettings("giving")]);
  const donate = t.pages.donate;
  const purposes = Object.entries(donate.purposes) as [keyof typeof purposeIcons, { title: string; text: string }][];

  return (
    <>
      <PageHero title={donate.title} intro={donate.intro} image={photos.newHouseFamily} />
      <Section>
        <SectionHeading title={donate.purposeTitle} align="center" />
        <CardGrid cols={4}>
          {purposes.map(([key, purpose]) => (
            <div key={key} className="h-full rounded-xl border border-ink-100 bg-white p-6 shadow-card">
              <IconBadge icon={purposeIcons[key]} tone="accent" />
              <h3 className="mt-4 text-lg font-bold">{purpose.title}</h3>
              <p className="mt-2 text-sm text-ink-600">{purpose.text}</p>
            </div>
          ))}
        </CardGrid>
      </Section>
      <Section tone="sand">
        <SectionHeading title={donate.methodsTitle} align="center" />
        <CardGrid>
          <MethodCard icon={CreditCard} title={donate.card.title} text={donate.card.text}>
            <ButtonLink href={giving.cardDonationUrl} variant="donate" className="w-full">
              {donate.card.cta}
            </ButtonLink>
          </MethodCard>
          <MethodCard icon={Smartphone} title={donate.momo.title} text={donate.momo.text}>
            <Badge tone="neutral">{t.common.comingSoon}</Badge>
          </MethodCard>
          <MethodCard icon={Smartphone} title={donate.airtel.title} text={donate.airtel.text}>
            <Badge tone="neutral">{t.common.comingSoon}</Badge>
          </MethodCard>
        </CardGrid>
      </Section>
      <Section id="in-kind">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
          <IconBadge icon={Package} className="size-16" />
          <h2 className="text-3xl font-extrabold">{donate.inKind.title}</h2>
          <p className="text-lg text-ink-600">{donate.inKind.text}</p>
          <ButtonLink href="/contact" variant="outline" className="mt-2">
            {donate.inKind.cta}
          </ButtonLink>
        </div>
      </Section>
    </>
  );
}

type MethodCardProps = { icon: typeof CreditCard; title: string; text: string; children: React.ReactNode };

function MethodCard({ icon, title, text, children }: MethodCardProps) {
  return (
    <div className="flex h-full flex-col gap-4 rounded-xl bg-white p-6 shadow-card">
      <IconBadge icon={icon} />
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="flex-1 text-ink-600">{text}</p>
      <div>{children}</div>
    </div>
  );
}
