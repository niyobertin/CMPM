import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentMethod } from "@cmp/shared/enums";
import type { PaymentProvider, ProviderStatus } from "./types";

/**
 * Paypack (https://docs.paypack.rw): one Rwandan aggregator for MTN MoMo and Airtel Money.
 * Configure PAYPACK_CLIENT_ID, PAYPACK_CLIENT_SECRET, PAYPACK_WEBHOOK_SECRET and PAYPACK_MODE
 * (development = test, production = live). Paypack routes each payment by the phone number.
 * TODO(provider): confirm minimum amount and status wording with Paypack once the account is active.
 */
export type PaypackConfig = { baseUrl: string; clientId: string; clientSecret: string; mode: "development" | "production"; webhookSecret: string };

export function paypackConfigFromEnv(): PaypackConfig | null {
  const { PAYPACK_CLIENT_ID, PAYPACK_CLIENT_SECRET, PAYPACK_MODE, PAYPACK_BASE_URL, PAYPACK_WEBHOOK_SECRET } = process.env;
  if (!PAYPACK_CLIENT_ID || !PAYPACK_CLIENT_SECRET) return null;
  return {
    baseUrl: PAYPACK_BASE_URL || "https://payments.paypack.rw/api",
    clientId: PAYPACK_CLIENT_ID,
    clientSecret: PAYPACK_CLIENT_SECRET,
    mode: PAYPACK_MODE === "production" ? "production" : "development",
    webhookSecret: PAYPACK_WEBHOOK_SECRET ?? "",
  };
}

// Access tokens last about 15 minutes; we reuse one until shortly before it expires.
let cachedToken: { value: string; until: number } | null = null;

async function accessToken(config: PaypackConfig, force = false): Promise<string> {
  if (!force && cachedToken && cachedToken.until > Date.now()) return cachedToken.value;
  const response = await fetch(`${config.baseUrl}/auth/agents/authorize`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret }),
  });
  if (!response.ok) throw new Error(`Paypack authorization failed (${response.status})`);
  const { access } = (await response.json()) as { access: string };
  cachedToken = { value: access, until: Date.now() + 12 * 60 * 1000 };
  return access;
}

/** Calls Paypack with a fresh token, retrying once if the token was rejected. */
async function call(config: PaypackConfig, path: string, init: RequestInit = {}): Promise<Response> {
  const send = async (force: boolean) =>
    fetch(`${config.baseUrl}${path}`, {
      ...init,
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${await accessToken(config, force)}`, "X-Webhook-Mode": config.mode, ...init.headers },
    });
  const response = await send(false);
  return response.status === 401 ? send(true) : response;
}

/** 2507XXXXXXXX → 07XXXXXXXX (the format Paypack expects). */
const localNumber = (phone: string) => `0${phone.replace(/^250/, "")}`;

/** Paypack says "successful" in some places and "success" in others; accept both. */
export function mapPaypackStatus(status: string | undefined): ProviderStatus {
  if (status === "successful" || status === "success") return "succeeded";
  if (status === "failed") return "failed";
  return "pending";
}

type PaypackEvent = { event_kind?: string; created_at?: string; data?: { status?: string } };

/** The outcome of a transaction from its events: the "processed" event decides; without one it is still pending. */
export function statusFromEvents(events: PaypackEvent[] | undefined): ProviderStatus {
  const processed = (events ?? []).filter((event) => event.event_kind === "transaction:processed");
  const latest = processed.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
  return mapPaypackStatus(latest?.data?.status);
}

export function paypackProvider(config: PaypackConfig, method: PaymentMethod): PaymentProvider {
  return {
    name: "paypack",
    method,
    isTest: config.mode === "development",
    async initiate(request) {
      const response = await call(config, "/transactions/cashin", {
        method: "POST",
        headers: { "Idempotency-Key": request.reference.replace(/[^A-Z0-9]/gi, "").slice(0, 32) },
        body: JSON.stringify({ amount: request.amountMinor, number: localNumber(request.phone ?? "") }),
      });
      if (!response.ok) throw new Error(`Paypack cashin failed (${response.status})`);
      const { ref } = (await response.json()) as { ref: string };
      return { providerReference: ref, next: { type: "approve_on_phone" } };
    },
    async checkStatus(providerReference) {
      // The events list is Paypack's record of a transaction: "created" (pending) then "processed" (successful or failed).
      const response = await call(config, `/events/transactions?ref=${encodeURIComponent(providerReference)}`);
      if (!response.ok) return "pending";
      return statusFromEvents(((await response.json()) as { transactions?: PaypackEvent[] }).transactions);
    },
  };
}

/**
 * Webhook signature: base64(HMAC-SHA256(raw body, webhook secret)) in the X-Paypack-Signature header.
 * Compared in constant time on the raw bytes (never re-serialised JSON).
 */
export function verifyPaypackSignature(rawBody: Buffer, signature: string | undefined, secret: string): boolean {
  if (!secret || !signature) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody).digest("base64"));
  const actual = Buffer.from(signature);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
