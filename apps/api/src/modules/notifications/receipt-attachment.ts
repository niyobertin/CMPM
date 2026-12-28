import { dataSource } from "../../data-source";
import { Donation, type Notification } from "../../entities";
import { receiptContent } from "../email/receipt-content";
import { receiptImage } from "../email/receipt-image";
import type { Attachment } from "../email/mailer";

/**
 * The receipt picture for a queued confirmation email, drawn at send time from the donation named in
 * its dedupe key ("donation:<id>:receipt:…"). A drawing problem never holds back the email itself.
 */
export async function receiptAttachments(notification: Notification): Promise<Attachment[]> {
  if (notification.kind !== "donation_receipt") return [];
  const id = notification.dedupeKey.split(":")[1];
  try {
    const donation = await dataSource.getRepository(Donation).findOne({ where: { id }, relations: { donor: true } });
    if (!donation || donation.status !== "succeeded") return [];
    const content = await receiptImage(receiptContent(donation));
    return [{ filename: `receipt-${donation.reference}.png`, content, contentType: "image/png" }];
  } catch (error) {
    console.error(`Receipt image failed for ${notification.dedupeKey}`, error);
    return [];
  }
}
