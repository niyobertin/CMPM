import { Network, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { categoryHref } from "@/config/navigation";
import { photos } from "@/content/photos";
import { getCategoryLinks, getRegionalProgrammes } from "@/content/programmes";
import { getPublicStudents } from "@/content/students";
import { intlLocales } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { fill } from "@/lib/fill";
import { trail } from "@/lib/trail";
import { ProgrammeCard } from "@/components/cards/programme-card";
import { LocalizedLink } from "@/components/ui/localized-link";
import { ChildrenBrowser } from "@/components/sponsorship/children-browser";
import { EmptyState } from "@/components/ui/empty-state";
import { PagedList } from "@/components/ui/paged-list";
import { SiteEmpty } from "@/components/ui/site-empty";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { FocusAreas } from "@/components/sections/focus-areas";
import { PageHero } from "@/components/sections/page-hero";

/** Existing pages that go deeper on a category, shown as an extra button on its filtered page. */
const categoryPages: Record<string, { href: string; label: (nav: Dictionary["nav"]) => string }> = {
  sponsorship: { href: "/sponsor", label: (nav) => nav.sponsorship },
  evangelism: { href: "/evangelism", label: (nav) => nav.evangelism },
};

/** The category whose page also lists the children waiting for a sponsor. */
const SPONSORSHIP = "sponsorship";

/** The public children available to sponsor: the same browser as the Sponsorship Program page. */
async function SponsorshipChildren({ t, intlLocale }: { t: Dictionary; intlLocale: string }) {
  const children = await getPublicStudents();
  return (
    <Section id="children">
      <SectionHeading title={t.child.listTitle} intro={t.child.listIntro} />
      {children.length > 0 ? (
        <ChildrenBrowser students={children} t={t.child} intlLocale={intlLocale} labels={{ pagination: t.pagination, noMatchTitle: t.empty.noMatchTitle, clearFilters: t.empty.clearFilters }} />
      ) : (
        <EmptyState icon={Users} title={t.empty.children.title} description={t.child.empty} />
      )}
    </Section>
  );
}

/**
 * The projects page: every project meant for this visitor's region, or only those of one category
 * (the Projects menu links here). Categories and projects both come from the dashboard.
 */
export async function ProjectsView({ category }: { category?: string }) {
  const [t, locale, regional, categories] = await Promise.all([getDictionary(), getLocale(), getRegionalProgrammes(), getCategoryLinks()]);
  const current = category ? categories.find((item) => item.slug === category) : undefined;
  if (category && !current) notFound();
  const programmes = current ? regional.filter((programme) => programme.category === current.slug) : regional;
  const work = t.pages.work;
  const more = current ? categoryPages[current.slug] : undefined;

  return (
    <>
      <PageHero
        breadcrumbs={current ? trail(t, current.label, { href: "/programmes", label: t.nav.projects }) : trail(t, t.nav.work)}
        title={current ? current.label : work.title}
        intro={current ? fill(work.categoryIntro, { category: current.label }) : work.intro}
        image={photos.learningClass}
        actions={[
          { href: "/donate", label: t.nav.donate, variant: "donate" },
          more ? { href: more.href, label: more.label(t.nav) } : { href: "/impact", label: t.nav.impact },
        ]}
      />
      {!current && <FocusAreas />}
      {current?.slug === SPONSORSHIP && <SponsorshipChildren t={t} intlLocale={intlLocales[locale]} />}
      <Section tone="sand">
        <SectionHeading title={current ? current.label : work.projectsTitle} />
        <CategoryChips categories={categories} active={current?.slug} allLabel={work.allProjects} />
        {programmes.length === 0 && (
          <SiteEmpty
            icon={Network}
            title={current ? fill(work.categoryEmptyTitle, { category: current.label }) : t.empty.programmes.title}
            text={current ? work.categoryEmptyText : t.empty.programmes.text}
            href={current ? "/programmes" : "/"}
            actionLabel={current ? work.allProjects : t.empty.backHome}
          />
        )}
        <PagedList grid={4} labels={t.pagination} tone="site">
          {programmes.map((programme) => (
            <ProgrammeCard key={programme.slug} programme={programme} moreLabel={t.common.learnMore} statusLabel={work[programme.status]} />
          ))}
        </PagedList>
      </Section>
      <CtaBand />
    </>
  );
}

type Chip = { href: string; label: string; active: boolean };

/** Quick filter under the heading: All, then each active category. The Projects menu offers the same links. */
function CategoryChips({ categories, active, allLabel }: { categories: { slug: string; label: string }[]; active?: string; allLabel: string }) {
  if (categories.length === 0) return null;
  const chips: Chip[] = [{ href: "/programmes", label: allLabel, active: !active }, ...categories.map((item) => ({ href: categoryHref(item.slug), label: item.label, active: item.slug === active }))];
  return (
    <nav aria-label={allLabel} className="-mt-4 mb-8 flex flex-wrap gap-2">
      {chips.map((chip) => (
        <LocalizedLink
          key={chip.href}
          href={chip.href}
          aria-current={chip.active ? "page" : undefined}
          className={cn(
            "rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
            chip.active ? "border-brand-600 bg-brand-600 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700",
          )}
        >
          {chip.label}
        </LocalizedLink>
      ))}
    </nav>
  );
}
