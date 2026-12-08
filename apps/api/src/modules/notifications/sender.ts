import { formatMoney } from "@cmp/shared/donations/config";
import { config } from "../../config";
import { dataSource } from "../../data-source";
import { Notification } from "../../entities";
import { receiptEmail } from "../email/templates";
import { sendEmail } from "../email/mailer";
import { senderId, smsProvider } from "../sms/providers";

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

type Result = { ok: true } | { ok: false; error: string };

type ReadyEmail = { subject: string; html: string; text: string };

async function deliver(notification: Notification): Promise<Result | null> {
  if (notification.kind === "staff-alert" || notification.kind === "email") {
    return sendEmail({ to: notification.recipient, ...(notification.payload as ReadyEmail) });
  }
  const payload = notification.payload as ReceiptPayload;
  if (notification.channel === "email") {
    const email = receiptEmail(payload);
    return sendEmail({ to: notification.recipient, ...email });
  }
  const provider = smsProvider();
  if (!provider) return null; // SMS not configured: leave it queued
  return provider.send(notification.recipient, receiptText(payload), senderId()).catch((error: Error) => ({ ok: false as const, error: error.message }));
}

/** Sends the outbox: donation receipts (email and/or SMS), staff alerts and other ready-made emails. */
export async function sendQueuedReceipts(): Promise<number> {
  const queued = await dataSource.getRepository(Notification).find({ where: { status: "queued" }, order: { createdAt: "ASC" }, take: 50 });
  for (const notification of queued) {
    const result = await deliver(notification);
    if (!result) continue;
    const attempts = notification.attempts + 1;
    await dataSource.getRepository(Notification).update(notification.id, result.ok
      ? { status: "sent", sentAt: new Date(), attempts }
      : { status: attempts >= 5 ? "failed" : "queued", lastError: result.error, attempts });
  }
  return queued.length;
}

/** Checks the outbox every minute while the API runs (and once at start-up). */
export function startReceiptSender(): void {
  setTimeout(() => void sendQueuedReceipts().catch((error) => console.error("Receipt sender failed", error)), 5_000).unref();
  setInterval(() => void sendQueuedReceipts().catch((error) => console.error("Receipt sender failed", error)), 60_000).unref();
}
