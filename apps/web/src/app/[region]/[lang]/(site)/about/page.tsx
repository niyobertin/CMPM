import { Eye, HeartHandshake, Quote } from "lucide-react";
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
import { IconBadge } from "@/components/ui/icon-badge";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { trail } from "@/lib/trail";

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
      <Section>
        <Reveal className="mx-auto max-w-3xl text-center">
          <div id="mission" className="scroll-mt-28">
            <p className="mb-4 text-xs font-semibold tracking-widest text-brand-700 uppercase">{t.home.visionEyebrow}</p>
            <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{about.missionTitle}</h2>
            <p className="mt-6 text-lg leading-relaxed text-ink-600 sm:text-xl">{about.missionText}</p>
          </div>
        </Reveal>
        <Stagger className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-2">
          <StaggerItem className="h-full">
            <div id="vision" className="h-full scroll-mt-28 rounded-3xl border border-ink-100 bg-white p-8 shadow-sm">
            <IconBadge icon={Eye} tone="accent" />
            <h3 className="mt-5 text-2xl font-semibold">{about.visionTitle}</h3>
            <p className="mt-3 leading-relaxed text-ink-600">{about.visionText}</p>
            </div>
          </StaggerItem>
          <StaggerItem className="h-full">
            <div id="purpose" className="h-full scroll-mt-28 rounded-3xl border border-ink-100 bg-white p-8 shadow-sm">
            <IconBadge icon={HeartHandshake} tone="brand" />
            <h3 className="mt-5 text-2xl font-semibold">{about.purposeTitle}</h3>
            <p className="mt-3 leading-relaxed text-ink-600">{about.purposeText}</p>
            </div>
          </StaggerItem>
        </Stagger>
        <Reveal className="mx-auto mt-6 max-w-5xl">
          <figure className="rounded-3xl bg-brand-950 px-8 py-10 text-center text-white sm:px-12">
            <Quote className="mx-auto size-8 text-accent-400" aria-hidden />
            <blockquote className="mt-4 font-display text-2xl leading-snug font-semibold sm:text-3xl">{t.home.scriptureText}</blockquote>
            <figcaption className="mt-4 text-xs font-semibold tracking-widest text-white/70 uppercase">{t.home.scriptureRef}</figcaption>
          </figure>
        </Reveal>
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
