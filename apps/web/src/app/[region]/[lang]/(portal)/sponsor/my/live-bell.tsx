"use client";

import { Bell } from "lucide-react";
import { useLiveNotifications } from "@/components/admin/use-live-notifications";
import { LocalizedLink } from "@/components/ui/localized-link";
import type { SponsorNotificationFeed } from "@/lib/sponsor-session";

/** The portal bell: the unread count moves by itself when something new arrives. */
export function LiveBell({ feed, label }: { feed: SponsorNotificationFeed; label: string }) {
  const { unread } = useLiveNotifications({ endpoint: "/api/sponsor/notifications", initial: feed });
  return (
    <LocalizedLink href="/sponsor/my?tab=notifications" className="relative grid size-11 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-50">
      <Bell className="size-6" aria-hidden />
      <span className="sr-only" aria-live="polite">{unread > 0 ? `${label} (${unread})` : label}</span>
      {unread > 0 && <span className="absolute top-1 right-1 grid min-w-5 place-items-center rounded-full bg-danger px-1 text-caption font-bold text-white" aria-hidden>{unread > 99 ? "99+" : unread}</span>}
    </LocalizedLink>
  );
}
