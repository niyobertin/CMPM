import { Bell } from "lucide-react";
import { io } from "next/cache";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { SponsorPortal } from "@/lib/sponsor-session";
import { LocalizedLink } from "@/components/ui/localized-link";
import { noticesFor } from "./notifications-view";

const RECENT_DAYS = 14;

/** ISO time two weeks ago: notices newer than this count as recent. */
const recentSince = () => new Date(Date.now() - RECENT_DAYS * 86_400_000).toISOString();

type NotificationsBellProps = { portal: SponsorPortal; t: Dictionary["portal"]; locale: Locale };

/** Bell linking to Notifications, with how many things happened in the last two weeks. */
export async function NotificationsBell({ portal, t, locale }: NotificationsBellProps) {
  await io(); // "recent" depends on today's date
  const since = recentSince();
  const count = noticesFor(portal, t, locale).filter((notice) => notice.date >= since).length;
  return (
    <LocalizedLink href="/sponsor/my?tab=notifications" className="relative grid size-11 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-50">
      <Bell className="size-6" aria-hidden />
      <span className="sr-only">{t.nav.notifications}</span>
      {count > 0 && <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-accent-600 px-1 text-caption font-bold text-white">{count}</span>}
    </LocalizedLink>
  );
}
