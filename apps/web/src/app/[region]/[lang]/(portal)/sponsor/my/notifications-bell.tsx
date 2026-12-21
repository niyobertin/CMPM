import { getSponsorNotifications, type SponsorPortal } from "@/lib/sponsor-session";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { LiveBell } from "./live-bell";

type NotificationsBellProps = { portal: SponsorPortal; t: Dictionary["portal"]; locale: Locale };

/** Bell linking to Notifications, with the live count of unread ones. */
export async function NotificationsBell({ t }: NotificationsBellProps) {
  const feed = await getSponsorNotifications();
  return <LiveBell feed={feed} label={t.nav.notifications} />;
}
