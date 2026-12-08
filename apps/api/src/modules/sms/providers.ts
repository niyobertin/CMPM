import { randomUUID } from "node:crypto";

export type SmsResult = { ok: true; providerMessageId: string } | { ok: false; error: string };

export interface SmsProvider {
  name: string;
  isTest: boolean;
  send(phone: string, body: string, senderId: string): Promise<SmsResult>;
}

/** Development only: pretends to send; numbers ending in 9 fail. Never contacts a phone. */
const simulator: SmsProvider = {
  name: "simulator",
  isTest: true,
  async send(phone) {
    return phone.endsWith("9") ? { ok: false, error: "Simulated failure" } : { ok: true, providerMessageId: `sim-${randomUUID()}` };
  },
};

/**
 * Africa's Talking bulk SMS (widely used in Rwanda). Configure AT_USERNAME and AT_API_KEY.
 * TODO(provider): verify with the Ministry's account and approved sender ID (CMPM-18).
 */
function africasTalking(username: string, apiKey: string): SmsProvider {
  const base = username === "sandbox" ? "https://api.sandbox.africastalking.com" : "https://api.africastalking.com";
  return {
    name: "africastalking",
    isTest: username === "sandbox",
    async send(phone, body, senderId) {
      const form = new URLSearchParams({ username, to: `+${phone}`, message: body, ...(senderId ? { from: senderId } : {}) });
      const response = await fetch(`${base}/version1/messaging`, {
        method: "POST",
        headers: { apiKey, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: form,
      });
      if (!response.ok) return { ok: false, error: `Provider error ${response.status}` };
      const data = (await response.json()) as { SMSMessageData?: { Recipients?: { messageId?: string; status?: string }[] } };
      const recipient = data.SMSMessageData?.Recipients?.[0];
      return recipient?.messageId && recipient.status === "Success" ? { ok: true, providerMessageId: recipient.messageId } : { ok: false, error: recipient?.status ?? "Not accepted" };
    },
  };
}

/** The configured provider, the simulator in development, or null when SMS isn't set up. */
export function smsProvider(): SmsProvider | null {
  const { AT_USERNAME, AT_API_KEY, SMS_SIMULATOR, NODE_ENV } = process.env;
  if (AT_USERNAME && AT_API_KEY) return africasTalking(AT_USERNAME, AT_API_KEY);
  return SMS_SIMULATOR === "1" && NODE_ENV !== "production" ? simulator : null;
}

/** Official sender ID once approved (e.g. "CMP"); until then the provider's default is used. */
export const senderId = () => process.env.SMS_SENDER_ID ?? "";

/** GSM-7 messages: 160 characters, or 153 per part when split. Other scripts: 70 / 67. */
export function segments(body: string): number {
  const unicode = /[^\n\r\x20-\x7E£¥èéùìòÇØøÅåÆæßÉ¡¿ÄÖÑÜ§äöñüà€]/.test(body);
  const [single, multi] = unicode ? [70, 67] : [160, 153];
  return body.length <= single ? 1 : Math.ceil(body.length / multi);
}
