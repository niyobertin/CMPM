import { ArrowRight } from "lucide-react";
import type { FocusArea } from "@/content/types";
import type { Dictionary } from "@/i18n/dictionaries";
import { focusIcons } from "@/components/ui/focus-icons";
import { IconBadge } from "@/components/ui/icon-badge";
import { LocalizedLink } from "@/components/ui/localized-link";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

const areas: { focus: FocusArea; slug: string }[] = [
  { focus: "shelter", slug: "safe-homes" },
  { focus: "water", slug: "clean-water" },
  { focus: "light", slug: "solar-light" },
  { focus: "learning", slug: "learning-support" },
];

/** "Our work": the four focus areas as panels of one bordered card, like the reference's highlights. */
export function FocusAreas({ t, moreLabel }: { t: Dictionary["focus"]; moreLabel: string }) {
  return (
    <Section>
      <SectionHeading eyebrow={t.eyebrow} title={t.title} intro={t.intro} align="center" />
      <Stagger className="grid gap-px overflow-hidden rounded-3xl border border-ink-100 bg-ink-100 sm:grid-cols-2 lg:grid-cols-4">
        {areas.map(({ focus, slug }) => (
          <StaggerItem key={focus} className="bg-white">
            <LocalizedLink href={`/programmes/${slug}`} className="group flex h-full flex-col gap-4 p-8 transition-colors hover:bg-sand-50">
              <IconBadge icon={focusIcons[focus]} tone={focus === "light" ? "accent" : "brand"} className="transition-transform duration-300 group-hover:scale-110" />
              <h3 className="text-xl font-semibold">{t[focus].title}</h3>
              <p className="leading-relaxed text-ink-600">{t[focus].text}</p>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-2 font-semibold text-ink-900">
                {moreLabel}
                <ArrowRight className="size-4 text-brand-600 transition-transform group-hover:translate-x-1" aria-hidden />
              </span>
            </LocalizedLink>
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}
