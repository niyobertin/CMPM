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

/** "Our blueprint": the four focus areas as linked cards. */
export function FocusAreas({ t }: { t: Dictionary["focus"] }) {
  return (
    <Section>
      <SectionHeading eyebrow={t.eyebrow} title={t.title} intro={t.intro} align="center" />
      <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {areas.map(({ focus, slug }) => (
          <StaggerItem key={focus}>
            <LocalizedLink
              href={`/programmes/${slug}`}
              className="group flex h-full flex-col gap-4 rounded-xl border border-ink-100 bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover"
            >
              <IconBadge icon={focusIcons[focus]} tone={focus === "light" ? "accent" : "brand"} className="transition-transform duration-300 group-hover:scale-110" />
              <h3 className="text-lg font-bold">{t[focus].title}</h3>
              <p className="text-sm leading-relaxed text-ink-600">{t[focus].text}</p>
            </LocalizedLink>
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}
