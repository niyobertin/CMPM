import { formatUsd } from "@cmp/shared/donations/config";
import { config } from "../../config";
import type { Notification } from "../../entities";
import { receiptEmail } from "../email/templates";
import { emailMode, sendEmail } from "../email/mailer";
import { receiptAttachments } from "./receipt-attachment";
import { claimDue, defer, markFailed, markSent, recordHeartbeat, recoverAbandoned } from "./outbox";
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
  return templates[locale](formatUsd(payload.amountMinor, payload.currency), payload.reference, link);
}

type Result = { ok: true } | { ok: false; error: string } | { deferred: string };

type ReadyEmail = { subject: string; html: string; text: string; headers?: Record<string, string>; replyTo?: string };

const isReadyEmail = (payload: Record<string, unknown>): payload is ReadyEmail => typeof payload.html === "string" && typeof payload.subject === "string";

async function sendSms(notification: Notification): Promise<Result> {
  const provider = smsProvider();
  if (!provider) return { deferred: "SMS is not configured (no provider)." };
  const payload = notification.payload as ReceiptPayload & { smsText?: string };
  const text = payload.smsText ?? receiptText(payload);
  return provider.send(notification.recipient, text, senderId()).catch((error: Error) => ({ ok: false as const, error: error.message }));
}

async function deliver(notification: Notification): Promise<Result> {
  if (notification.channel === "sms") return sendSms(notification);
  if (emailMode() === "off") return { deferred: "Email is not configured (SMTP_HOST or SMTP_URL)." };
  const payload = notification.payload;
  const email = isReadyEmail(payload) ? payload : receiptEmail(payload as ReceiptPayload);
  return sendEmail({ to: notification.recipient, ...email, attachments: await receiptAttachments(notification) });
}

async function settle(notification: Notification, result: Result): Promise<"sent" | "retry" | "dead" | "deferred"> {
  if ("deferred" in result) {
    await defer(notification.id, result.deferred);
    return "deferred";
  }
  const attempts = notification.attempts + 1;
  if (result.ok) {
    await markSent(notification.id, attempts);
    return "sent";
  }
  return markFailed(notification.id, attempts, result.error);
}

export type SendSummary = { claimed: number; sent: number; retry: number; dead: number; deferred: number; recovered: number };

/**
 * One pass over the outbox: recovers abandoned messages, claims due ones (safe with several workers),
 * sends each, and either marks it sent, schedules a retry with backoff, or dead-letters it.
 */
export async function sendQueuedMessages(): Promise<SendSummary> {
  const summary: SendSummary = { claimed: 0, sent: 0, retry: 0, dead: 0, deferred: 0, recovered: await recoverAbandoned() };
  const claimed = await claimDue();
  summary.claimed = claimed.length;
  for (const notification of claimed) {
    const result = await deliver(notification).catch((error: Error): Result => ({ ok: false, error: error.message }));
    summary[await settle(notification, result)] += 1;
  }
  await recordHeartbeat(summary.claimed);
  return summary;
}

let running = false;

async function runOnce(): Promise<void> {
  if (running) return; // a slow pass must not overlap the next tick
  running = true;
  try {
    await sendQueuedMessages();
  } catch (error) {
    console.error("Outbox sender failed", error);
  } finally {
    running = false;
  }
}

/** Checks the outbox every 30 seconds while the API runs (and once at start-up). Real-time bells do not depend on it. */
export function startReceiptSender(): void {
  setTimeout(() => void runOnce(), 5_000).unref();
  setInterval(() => void runOnce(), 30_000).unref();
}
