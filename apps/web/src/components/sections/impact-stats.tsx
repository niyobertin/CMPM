import { getImpactStats } from "@/content/community";
import type { ImpactStat } from "@/content/types";
import { intlLocales } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { Container } from "@/components/ui/layout";
import { CountUp } from "@/components/motion/count-up";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

type ImpactStatsProps = {
  /** Pull the card up over the hero above it (home page). */
  overlap?: boolean;
};

/** White card of impact counters; figures count up when scrolled into view. */
export async function ImpactStats({ overlap = false }: ImpactStatsProps) {
  const [t, locale, stats] = await Promise.all([getDictionary(), getLocale(), getImpactStats()]);
  return (
    <section className={cn("relative z-10 bg-sand-100", overlap ? "pb-12" : "py-12")}>
      <Container>
        <h2 className="sr-only">{t.home.statsTitle}</h2>
        <Stagger
          className={cn(
            "grid grid-cols-2 gap-6 rounded-2xl bg-white p-6 shadow-card sm:p-8 lg:grid-cols-4",
            overlap && "-translate-y-10",
          )}
        >
          {stats.map((stat) => (
            <StaggerItem key={stat.key}>
              <p className="font-display text-3xl font-extrabold text-brand-800 sm:text-4xl">
                <StatValue stat={stat} locale={intlLocales[locale]} />
              </p>
              <p className="mt-1 text-sm text-ink-600">{t.home.stats[stat.key]}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Container>
    </section>
  );
}

function StatValue({ stat, locale }: { stat: ImpactStat; locale: string }) {
  if (stat.value === null) return <span aria-label="To be confirmed">[#]</span>;
  return <CountUp value={stat.value} suffix={stat.suffix} locale={locale} />;
}
