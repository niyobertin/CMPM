import { getImpactStats } from "@/content/community";
import type { ImpactStat } from "@/content/types";
import { intlLocales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { Container } from "@/components/ui/layout";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { Stagger, StaggerItem } from "@/components/motion/stagger";
import { GiveBanner } from "./give-banner";

/** White impact band: heading beside a short text, four counters split by rules, then the green giving banner. */
export async function ImpactStats() {
  const [t, locale, stats] = await Promise.all([getDictionary(), getLocale(), getImpactStats()]);
  return (
    <section className="bg-white py-16 sm:py-24">
      <Container>
        <Reveal className="grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-20">
          <div>
            <p className="mb-4 text-xs font-semibold tracking-widest text-ink-900 uppercase">{t.home.impactEyebrow}</p>
            <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">{t.home.statsTitle}</h2>
          </div>
          <p className="leading-relaxed text-ink-600">{t.home.impactText}</p>
        </Reveal>
        <Stagger className="mt-14 grid grid-cols-2 gap-y-10 lg:grid-cols-4 lg:divide-x lg:divide-ink-100">
          {stats.map((stat) => (
            <StaggerItem key={stat.key} className="px-4 text-center">
              <p className="font-display text-4xl font-semibold text-ink-900 sm:text-5xl">
                <StatValue stat={stat} locale={intlLocales[locale]} />
              </p>
              <p className="mt-2 text-sm text-ink-600">{t.home.stats[stat.key]}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <GiveBanner t={t.home} />
      </Container>
    </section>
  );
}

function StatValue({ stat, locale }: { stat: ImpactStat; locale: string }) {
  if (stat.value === null) return <span aria-label="To be confirmed">[#]</span>;
  return <CountUp value={stat.value} suffix={stat.suffix} locale={locale} />;
}
