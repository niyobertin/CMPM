import { notificationEvents, type NotificationEventType } from "@cmp/shared/notifications";
import { normalizeRwandaPhone } from "@cmp/shared/donations/config";
import { dataSource } from "../../data-source";
import { Notification, SponsorNotification } from "../../entities";
import { publish, sponsorChannel, type LiveNotification } from "./hub";
import { channelEnabled, optedOut } from "./preferences";
import { addUnsubscribe, sponsorUnsubscribeUrl } from "./unsubscribe";
import type { ReadyEmail } from "./staff";

type SponsorAlert = {
  event: NotificationEventType;
  /** Sponsor's email: identifies the portal session and receives the email. */
  email: string;
  title: string;
  body: string;
  /** Portal path (e.g. /sponsor/my?tab=payments); opened from the bell. */
  link?: string;
  /** Names this occurrence; the same key never notifies the sponsor twice. */
  dedupeKey: string;
  /** Email for this event. Must not contain private child or family details beyond what the sponsor already sees. */
  mail?: ReadyEmail;
  /** Short SMS (English or Kinyarwanda text prepared by the caller) and the phone to send it to. */
  sms?: { phone: string; text: string };
};

export function toLiveSponsor(row: SponsorNotification): LiveNotification {
  return { id: row.id, kind: row.kind, category: row.category, severity: row.severity, title: row.title, body: row.body, link: row.link, read: Boolean(row.readAt), createdAt: row.createdAt.toISOString() };
}

/**
 * Tells one sponsor or donor about something that concerns only them: a bell notification in the portal
 * (live when open), an email and, for critical events, an SMS. Guests without a portal still get the email.
 * Transactional events (receipts, failed payments) are always emailed; the rest follow preferences.
 */
export async function notifySponsor(alert: SponsorAlert): Promise<void> {
  const definition = notificationEvents[alert.event];
  const email = alert.email.trim().toLowerCase();
  if (!email) return;
  const transactional = "transactional" in definition && definition.transactional;

  if (await channelEnabled("sponsor", email, definition.category, "in_app")) await pushInApp(alert, email);

  if (alert.mail && (transactional || (await channelEnabled("sponsor", email, definition.category, "email")))) {
    const mail = transactional ? alert.mail : addUnsubscribe(alert.mail, sponsorUnsubscribeUrl(email, definition.category));
    await queue({ channel: "email", kind: "email", category: definition.category, dedupeKey: `${alert.dedupeKey}:email`, recipient: email, payload: mail });
  }

  const phone = alert.sms ? normalizeRwandaPhone(alert.sms.phone) : null;
  if (alert.sms && phone && transactional && !(await optedOut("sponsor", email, definition.category, "sms"))) {
    await queue({ channel: "sms", kind: "sms", category: definition.category, dedupeKey: `${alert.dedupeKey}:sms`, recipient: phone, payload: { smsText: alert.sms.text.slice(0, 300) } });
  }
}

async function pushInApp(alert: SponsorAlert, email: string): Promise<void> {
  const definition = notificationEvents[alert.event];
  const repository = dataSource.getRepository(SponsorNotification);
  const inserted = await repository.createQueryBuilder().insert().values({ email, kind: alert.event, category: definition.category, severity: definition.severity, title: alert.title, body: alert.body, link: alert.link ?? "", dedupeKey: `${alert.dedupeKey}:${email}` }).orIgnore().returning("id").execute();
  const id = (inserted.raw as Array<{ id: string }>)[0]?.id;
  if (!id) return;
  const row = await repository.findOneBy({ id });
  if (row) publish(sponsorChannel(email), toLiveSponsor(row));
}

async function queue(message: { channel: "email" | "sms"; kind: string; category: string; dedupeKey: string; recipient: string; payload: Record<string, unknown> }): Promise<void> {
  await dataSource.createQueryBuilder().insert().into(Notification).values(message as never).orIgnore().execute();
}
