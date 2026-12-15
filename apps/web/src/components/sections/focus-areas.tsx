import type { FocusArea, Programme } from "@/content/types";
import { getRegionalProgrammes } from "@/content/programmes";
import { getDictionary } from "@/i18n/dictionaries";
import { focusIcons } from "@/components/ui/focus-icons";
import { IconBadge } from "@/components/ui/icon-badge";
import { LocalizedLink } from "@/components/ui/localized-link";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stagger, StaggerItem } from "@/components/motion/stagger";

const focusOrder: FocusArea[] = ["shelter", "water", "light", "learning"];

/** The first published programme of each focus area, in admin order. */
function leadProgrammes(programmes: Programme[]): Programme[] {
  return focusOrder.flatMap((focus) => programmes.find((programme) => programme.focus === focus) ?? []);
}

/** "Our blueprint": one card per focus area, each showing and linking to that area's programme from the dashboard. */
export async function FocusAreas() {
  const [t, programmes] = await Promise.all([getDictionary(), getRegionalProgrammes()]);
  const leads = leadProgrammes(programmes);
  if (leads.length === 0) return null;
  return (
    <Section>
      <SectionHeading eyebrow={t.focus.eyebrow} title={t.focus.title} intro={t.focus.intro} align="center" />
      <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {leads.map((programme) => (
          <StaggerItem key={programme.slug}>
            <FocusCard programme={programme} />
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  );
}

function FocusCard({ programme }: { programme: Programme }) {
  return (
    <LocalizedLink
      href={`/programmes/${programme.slug}`}
      className="group flex h-full flex-col gap-4 rounded-xl border border-ink-100 bg-white p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card-hover"
    >
      <IconBadge icon={focusIcons[programme.focus]} tone={programme.focus === "light" ? "accent" : "brand"} className="transition-transform duration-300 group-hover:scale-110" />
      <h3 className="text-lg font-bold">{programme.title}</h3>
      <p className="line-clamp-4 text-sm leading-relaxed text-ink-600">{programme.summary}</p>
    </LocalizedLink>
  );
}
