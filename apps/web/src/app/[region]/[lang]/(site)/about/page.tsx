import { photos } from "@/content/photos";
import { getTeam } from "@/content/team";
import { TeamCard } from "@/components/cards/team-card";
import { getDictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { PhotoCollage } from "@/components/sections/photo-collage";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { trail } from "@/lib/trail";

const collage = [photos.motherAndBaby, photos.shoesGift, photos.childrenOutside, photos.foodJoy];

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
        image={photos.greetingChildren}
        actions={[
          { href: "/donate", label: t.nav.donate, variant: "donate" },
          { href: "/programmes", label: t.nav.work },
        ]}
      />
      <Section className="overflow-hidden">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal className="space-y-8">
            <div id="mission" className="scroll-mt-28">
              <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{t.home.visionEyebrow}</p>
              <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{about.missionTitle}</h2>
              <p className="mt-6 text-lg leading-relaxed text-ink-600">{about.missionText}</p>
            </div>
            <div id="vision" className="scroll-mt-28 border-l-2 border-accent-400 pl-6">
              <h3 className="text-xl font-semibold">{about.visionTitle}</h3>
              <p className="mt-2 leading-relaxed text-ink-600">{about.visionText}</p>
            </div>
            <div id="purpose" className="scroll-mt-28 border-l-2 border-brand-200 pl-6">
              <h3 className="text-xl font-semibold">{about.purposeTitle}</h3>
              <p className="mt-2 leading-relaxed text-ink-600">{about.purposeText}</p>
              <p className="mt-5 font-display font-semibold text-ink-900">{t.home.scriptureText}</p>
              <p className="mt-1 text-xs font-semibold tracking-widest text-ink-500 uppercase">{t.home.scriptureRef}</p>
            </div>
          </Reveal>
          <PhotoCollage photos={collage} />
        </div>
      </Section>
      <Section>
        <SectionHeading title={about.valuesTitle} align="center" />
        <Stagger className="grid gap-px overflow-hidden rounded-3xl border border-ink-100 bg-ink-100 sm:grid-cols-2 lg:grid-cols-4">
          {about.values.map((value, index) => (
            <StaggerItem key={value.title} className="bg-white p-8">
              <span className="font-display text-4xl font-semibold text-brand-400">{String(index + 1).padStart(2, "0")}.</span>
              <h3 className="mt-4 text-xl font-semibold">{value.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-600">{value.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>
      {team.length > 0 && (
        <Section>
          <SectionHeading title={about.teamTitle} intro={about.teamIntro} align="center" />
          <Stagger className="flex flex-wrap justify-center gap-6">
            {team.map((member) => (
              <StaggerItem key={member.slug} className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]">
                <TeamCard member={member} />
              </StaggerItem>
            ))}
          </Stagger>
        </Section>
      )}
      <CtaBand />
    </>
  );
}
