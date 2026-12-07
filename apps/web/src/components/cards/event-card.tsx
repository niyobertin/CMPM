import { Clock, MapPin } from "lucide-react";
import type { EventItem } from "@/content/types";
import type { Locale } from "@/i18n/config";
import { dateBadgeParts } from "@/lib/format";
import { CardMore, CardShell } from "./card-shell";

type EventCardProps = { event: EventItem; locale: Locale; moreLabel: string };

export function EventCard({ event, locale, moreLabel }: EventCardProps) {
  return (
    <CardShell href={`/events/${event.slug}`} image={event.image} badge={<DateBadge iso={event.startsAt} locale={locale} />}>
      <h3 className="text-lg font-bold">{event.title}</h3>
      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-ink-600">{event.summary}</p>
      <ul className="mt-3 space-y-1 text-xs text-ink-500">
        <li className="flex items-center gap-1.5">
          <Clock className="size-3.5" aria-hidden /> {event.time}
        </li>
        <li className="flex items-center gap-1.5">
          <MapPin className="size-3.5" aria-hidden /> {event.location}
        </li>
      </ul>
      <CardMore label={moreLabel} />
    </CardShell>
  );
}

function DateBadge({ iso, locale }: { iso: string; locale: Locale }) {
  const { day, month } = dateBadgeParts(iso, locale);
  return (
    <time dateTime={iso} className="flex size-14 flex-col items-center justify-center rounded-lg bg-white text-center shadow-card">
      <span className="font-display text-xl leading-none font-extrabold text-ink-900">{day}</span>
      <span className="text-xs font-semibold text-accent-600 uppercase">{month}</span>
    </time>
  );
}
