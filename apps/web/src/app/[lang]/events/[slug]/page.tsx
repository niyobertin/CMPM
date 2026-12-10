import { CalendarDays, Clock, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { getEvent, getEventSlugs } from "@/content/events";
import type { EventItem } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";
import { ButtonLink } from "@/components/ui/button";
import { Section } from "@/components/ui/layout";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";

export async function generateStaticParams() {
  return (await getEventSlugs()).map((slug) => ({ slug }));
}

/** The whole page depends on the slug, so let this route block instead of streaming an empty shell. */
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[lang]/events/[slug]">) {
  const event = await getEvent((await params).slug);
  return event ? pageMetadata(event.title, event.summary, event.image.src) : {};
}

export default async function EventPage({ params }: PageProps<"/[lang]/events/[slug]">) {
  const { slug } = await params;
  const [t, locale, event] = await Promise.all([getDictionary(), getLocale(), getEvent(slug)]);
  if (!event) notFound();

  return (
    <>
      <PageHero eyebrow={formatDate(event.startsAt, locale)} title={event.title} intro={event.summary} image={event.image} />
      <Section>
        <div className="grid gap-12 lg:grid-cols-3">
          <Reveal className="space-y-5 text-lg leading-relaxed text-ink-700 lg:col-span-2">
            {event.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </Reveal>
          <Reveal delay={0.1}>
            <EventFacts event={event} locale={locale} t={t} />
          </Reveal>
        </div>
      </Section>
      <CtaBand />
    </>
  );
}

function EventFacts({ event, locale, t }: { event: EventItem; locale: Locale; t: Dictionary }) {
  const facts = [
    { icon: CalendarDays, label: t.common.date, value: formatDate(event.startsAt, locale) },
    { icon: Clock, label: t.common.time, value: event.time },
    { icon: MapPin, label: t.common.location, value: event.location },
  ];
  return (
    <aside className="space-y-5 rounded-2xl border border-ink-100 bg-sand-50 p-6">
      {facts.map(({ icon: Icon, label, value }) => (
        <div key={label} className="flex gap-3">
          <Icon className="mt-0.5 size-5 text-brand-700" aria-hidden />
          <div>
            <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">{label}</p>
            <p className="font-semibold text-ink-900">{value}</p>
          </div>
        </div>
      ))}
      {event.isUpcoming && (
        <ButtonLink href="/contact" variant="donate" className="w-full">
          {t.pages.events.register}
        </ButtonLink>
      )}
    </aside>
  );
}
