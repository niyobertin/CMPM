import { roles } from "@cmp/shared/enums";
import { can, roleLabels, type Permission } from "@cmp/shared/permissions";
import { Mail, Bell, Smartphone } from "lucide-react";
import { Panel } from "@/components/admin/panel";
import { getPreferences, listEvents } from "@/cms/notifications-store";
import { ActionButton } from "@/components/admin/action-button";
import { sendTestNotificationAction } from "./actions";
import { PreferenceToggles } from "./preference-toggles";

const channelIcons = { in_app: Bell, email: Mail, sms: Smartphone } as const;

/** Your own channels per category, plus the list of events and who is told (read from the same catalogue the server uses). */
export async function PreferencesView() {
  const [prefs, events] = await Promise.all([getPreferences(), listEvents()]);
  const staffEvents = events.filter((event) => event.audience === "staff");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Notification preferences" description="Choose how and when you get notified. Staff alerts are not sent by SMS.">
        <PreferenceToggles categories={prefs.categories} channels={prefs.channels.filter((channel) => channel !== "sms")} initial={prefs.preferences} />
        <ActionButton action={sendTestNotificationAction} success="Test notification sent" variant="outline" className="mt-4 h-9 px-3 text-caption"><Bell className="size-4" aria-hidden /> Send myself a test notification</ActionButton>
      </Panel>
      <Panel title="Who gets notified?" description="Recipients follow staff roles; nobody is listed by hand.">
        <ul className="divide-y divide-ink-100 text-caption">
          {staffEvents.map((event) => (
            <li key={event.key} className="flex items-start justify-between gap-3 py-2">
              <span className="font-semibold text-ink-900">{event.label}</span>
              <span className="flex items-center gap-2 text-right text-ink-600">
                {event.permission ? roles.filter((role) => can(role, event.permission as Permission) && role !== "viewer").map((role) => roleLabels[role]).join(", ") : "—"}
                <span className="flex gap-1 text-ink-400" aria-label={`Channels: ${event.channels.join(", ")}`}>{event.channels.filter((c) => c !== "sms").map((c) => { const Icon = channelIcons[c as keyof typeof channelIcons]; return <Icon key={c} className="size-3.5" aria-hidden />; })}</span>
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
