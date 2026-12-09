import { Ear, HandHeart, Handshake, Share2 } from "lucide-react";
import Image from "next/image";
import { photos } from "@/content/photos";
import { getTeam } from "@/content/team";
import { TeamCard } from "@/components/cards/team-card";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { CardGrid } from "@/components/ui/card-grid";
import { IconBadge } from "@/components/ui/icon-badge";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { PartnersStrip } from "@/components/sections/partners-strip";
import { trail } from "@/lib/trail";

const valueIcons = [Ear, Share2, Handshake, HandHeart];

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.about.title, t.pages.about.intro);
}

export default async function AboutPage() {
  const [t, team] = await Promise.all([getDictionary(), getTeam()]);
  const about = t.pages.about;
  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.about)}
        title={about.title}
        intro={about.intro}
        image={photos.villageWalk}
        actions={[
          { href: "/donate", label: t.nav.donate, variant: "donate" },
          { href: "/programmes", label: t.nav.work },
        ]}
      />
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-card-hover">
            <Image src={photos.visitWithMothers.src} alt={photos.visitWithMothers.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </Reveal>
          <Reveal delay={0.15} className="space-y-8">
            <TextBlock title={about.missionTitle} text={about.missionText} />
            <TextBlock title={about.purposeTitle} text={about.purposeText} />
          </Reveal>
        </div>
      </Section>
      <Section tone="sand">
        <SectionHeading title={about.valuesTitle} align="center" />
        <CardGrid cols={4}>
          {about.values.map((value, index) => (
            <div key={value.title} className="h-full rounded-xl bg-white p-6 shadow-card">
              <IconBadge icon={valueIcons[index]} />
              <h3 className="mt-4 text-lg font-bold">{value.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600">{value.text}</p>
            </div>
          ))}
        </CardGrid>
      </Section>
      {team.length > 0 && (
        <Section>
          <SectionHeading title={about.teamTitle} intro={about.teamIntro} />
          <CardGrid cols={4}>
            {team.map((member) => (
              <TeamCard key={member.slug} member={member} />
            ))}
          </CardGrid>
        </Section>
      )}
      <PartnersStrip />
      <CtaBand />
    </>
  );
}

function TextBlock({ title, text }: { title: string; text: string }) {
  return (
    <div>
      <h2 className="text-3xl font-extrabold">{title}</h2>
      <p className="mt-4 text-lg leading-relaxed text-ink-600">{text}</p>
    </div>
  );
}
