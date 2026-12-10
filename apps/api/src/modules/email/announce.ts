import { primaryText, type LocalizedText } from "@cmp/shared/localized";
import { IsNull } from "typeorm";
import { dataSource } from "../../data-source";
import { ContentEntry, NewsletterCampaign } from "../../entities";
import { announcedTypes, announcementEmail, announcementLink, isCurrent, type Announcement, type AnnouncedType } from "./announcement-email";
import { emailMode, sendEmail } from "./mailer";
import { audience } from "./newsletter";

type SavedEntry = Pick<ContentEntry, "id" | "type" | "slug" | "status" | "data" | "announcedAt">;

const isAnnounced = (type: string): type is AnnouncedType => type in announcedTypes;

/**
 * Marks the entry as announced, if it is a published event or campaign not announced before.
 * A single conditional UPDATE, so two saves at the same moment cannot both send the email.
 */
async function claim(entry: SavedEntry): Promise<boolean> {
  if (!isAnnounced(entry.type) || entry.status !== "published" || entry.announcedAt) return false;
  const result = await dataSource.getRepository(ContentEntry).update({ id: entry.id, announcedAt: IsNull() }, { announcedAt: new Date() });
  return (result.affected ?? 0) > 0;
}

/** Sends the announcement to every active subscriber and records it in the newsletter history. */
async function send(entry: Announcement, userId: string | null): Promise<void> {
  const subscribers = await audience("all");
  if (subscribers.length === 0) return;
  const repository = dataSource.getRepository(NewsletterCampaign);
  const sample = announcementEmail(entry, { email: "", locale: "en" });
  const title = primaryText(entry.data.title as LocalizedText | undefined);
  const campaign = await repository.save(
    repository.create({ subject: sample.subject, body: `${title}\n\n${announcementLink(entry, "en")}`, recipients: subscribers.length, createdBy: userId }),
  );
  let delivered = 0;
  for (const subscriber of subscribers) {
    if ((await sendEmail(announcementEmail(entry, subscriber))).ok) delivered += 1;
  }
  await repository.update(campaign.id, { status: "sent", delivered, failed: subscribers.length - delivered, sentAt: new Date() });
}

/**
 * Called after an entry is saved or published: emails subscribers about a new event or
 * campaign once, in the background, so the editor's save is not slowed down.
 */
export async function announceIfNew(entry: SavedEntry, userId: string | null): Promise<void> {
  // Claimed even while email is off, so setting up SMTP later never emails about old entries.
  if (!(await claim(entry)) || emailMode() === "off") return;
  const announcement = { type: entry.type as AnnouncedType, slug: entry.slug, data: entry.data };
  if (!isCurrent(announcement)) return;
  setImmediate(() => void send(announcement, userId).catch((error) => console.error("Announcement email failed", error)));
}
