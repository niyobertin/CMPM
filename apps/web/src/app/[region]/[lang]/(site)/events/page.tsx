import { CalendarDays } from "lucide-react";
import { getPastEvents, getUpcomingEvents } from "@/content/events";
import { photos } from "@/content/photos";
import type { EventItem } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { EventCard } from "@/components/cards/event-card";
import { PagedList } from "@/components/ui/paged-list";
import { SiteEmpty } from "@/components/ui/site-empty";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { trail } from "@/lib/trail";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.events.title, t.pages.events.intro);
}

export default async function EventsPage() {
  const [t, locale, upcoming, past] = await Promise.all([getDictionary(), getLocale(), getUpcomingEvents(), getPastEvents()]);
  const events = t.pages.events;
  return (
    <>
      <PageHero breadcrumbs={trail(t, t.nav.events)}
        title={events.title}
        intro={events.intro}
        image={photos.communityDance}
        actions={[
          { href: "/contact", label: events.getInvolved, variant: "donate" },
          { href: "/programmes", label: t.nav.work },
        ]}
      />
      {/* A list with nothing in it is left out; with no events at all, one friendly note stays. */}
      {(upcoming.length > 0 || past.length === 0) && (
        <Section>
          <SectionHeading title={events.upcoming} intro={events.upcomingIntro} />
          {upcoming.length > 0 ? <EventList events={upcoming} locale={locale} moreLabel={t.common.learnMore} t={t} /> : <SiteEmpty icon={CalendarDays} {...t.empty.upcomingEvents} href="/contact" actionLabel={events.getInvolved} />}
        </Section>
      )}
      {past.length > 0 && (
        <Section tone="sand">
          <SectionHeading title={events.past} intro={events.pastIntro} />
          <EventList events={past} locale={locale} moreLabel={t.common.readMore} t={t} />
        </Section>
      )}
      <CtaBand />
    </>
  );
}

function EventList({ events, locale, moreLabel, t }: { events: EventItem[]; locale: Locale; moreLabel: string; t: Dictionary }) {
  return (
    <PagedList grid={3} labels={t.pagination} tone="site">
      {events.map((event) => (
        <EventCard key={event.slug} event={event} locale={locale} moreLabel={moreLabel} />
      ))}
    </PagedList>
  );
}
