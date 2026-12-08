import { formatMoney } from "@cmp/shared/donations/config";
import { config } from "../../config";
import { dataSource } from "../../data-source";
import { Notification } from "../../entities";
import { senderId, smsProvider } from "./providers";

type ReceiptPayload = { reference: string; amountMinor: number; currency: string; locale: string; name: string; token: string };

const templates: Record<string, (amount: string, reference: string, link: string) => string> = {
  en: (amount, reference, link) => `Thank you! Your gift of ${amount} to Comfort My People was received. Ref ${reference}. Receipt: ${link}`,
  fr: (amount, reference, link) => `Merci ! Votre don de ${amount} à Comfort My People est bien reçu. Réf ${reference}. Reçu : ${link}`,
  sw: (amount, reference, link) => `Asante! Mchango wako wa ${amount} kwa Comfort My People umepokelewa. Kumb ${reference}. Risiti: ${link}`,
  rw: (amount, reference, link) => `Murakoze! Inkunga yanyu ya ${amount} kuri Comfort My People yakiriwe. Ref ${reference}. Inyemezabwishyu: ${link}`,
};

function receiptText(payload: ReceiptPayload): string {
  const locale = payload.locale in templates ? payload.locale : "en";
  const link = `${config.siteUrl}/${locale}/donate/receipt/${payload.reference}?t=${payload.token}`;
  return templates[locale](formatMoney(payload.amountMinor, payload.currency), payload.reference, link);
}

/** Sends queued SMS receipts (one per confirmed donation, see the notifications outbox). */
export async function sendQueuedReceipts(): Promise<number> {
  const provider = smsProvider();
  if (!provider) return 0;
  const queued = await dataSource.getRepository(Notification).find({ where: { channel: "sms", status: "queued" }, take: 50 });
  for (const notification of queued) {
    const result = await provider.send(notification.recipient, receiptText(notification.payload as ReceiptPayload), senderId()).catch((error: Error) => ({ ok: false as const, error: error.message }));
    const attempts = notification.attempts + 1;
    await dataSource.getRepository(Notification).update(notification.id, result.ok
      ? { status: "sent", sentAt: new Date(), attempts }
      : { status: attempts >= 5 ? "failed" : "queued", lastError: result.error, attempts });
  }
  return queued.length;
}

/** Checks the outbox every minute while the API runs. */
export function startReceiptSender(): void {
  setInterval(() => void sendQueuedReceipts().catch((error) => console.error("Receipt SMS sender failed", error)), 60_000).unref();
}
