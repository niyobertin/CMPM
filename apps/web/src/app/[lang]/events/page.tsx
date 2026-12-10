import { getPastEvents, getUpcomingEvents } from "@/content/events";
import { photos } from "@/content/photos";
import type { EventItem } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { pageMetadata } from "@/lib/metadata";
import { EventCard } from "@/components/cards/event-card";
import { CardGrid } from "@/components/ui/card-grid";
import { Section } from "@/components/ui/layout";
import { SectionHeading } from "@/components/ui/section-heading";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

export async function generateMetadata() {
  const t = await getDictionary();
  return pageMetadata(t.pages.events.title, t.pages.events.intro);
}

export default async function EventsPage() {
  const [t, locale, upcoming, past] = await Promise.all([getDictionary(), getLocale(), getUpcomingEvents(), getPastEvents()]);
  const events = t.pages.events;
  return (
    <>
      <PageHero
        title={events.title}
        intro={events.intro}
        image={photos.waterInstall}
        actions={[
          { href: "/contact", label: events.getInvolved, variant: "donate" },
          { href: "/programmes", label: t.nav.work },
        ]}
      />
      <Section>
        <SectionHeading title={events.upcoming} intro={events.upcomingIntro} />
        <EventList events={upcoming} locale={locale} moreLabel={t.common.learnMore} />
      </Section>
      <Section tone="sand">
        <SectionHeading title={events.past} intro={events.pastIntro} />
        <EventList events={past} locale={locale} moreLabel={t.common.readMore} />
      </Section>
      <CtaBand />
    </>
  );
}

function EventList({ events, locale, moreLabel }: { events: EventItem[]; locale: Locale; moreLabel: string }) {
  return (
    <CardGrid>
      {events.map((event) => (
        <EventCard key={event.slug} event={event} locale={locale} moreLabel={moreLabel} />
      ))}
    </CardGrid>
  );
}
