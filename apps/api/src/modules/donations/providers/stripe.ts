import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentProvider, PaymentRequest, ProviderStatus } from "./types";

/**
 * Card gifts through Stripe Checkout (https://docs.stripe.com/payments/checkout).
 * The donor pays on Stripe's hosted page and comes back to our thank-you page. We never trust the
 * redirect or a webhook body: the status always comes from Stripe's API (`checkStatus`).
 * One-time gifts use a payment session; monthly gifts a subscription session.
 */
export type StripeConfig = {
  secretKey: string;
  /** Signing secret of the webhook endpoint (whsec_…). Without it, webhooks are refused. */
  webhookSecret: string | null;
  isTest: boolean;
};

const API = "https://api.stripe.com/v1";

export function stripeConfigFromEnv(): StripeConfig | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) return null;
  return { secretKey, webhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || null, isTest: secretKey.startsWith("sk_test_") };
}

type Session = { id: string; url: string | null; status: "open" | "complete" | "expired"; payment_status: "paid" | "unpaid" | "no_payment_required" };

export async function stripeApi<T>(config: StripeConfig, path: string, body?: URLSearchParams): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${config.secretKey}`, ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}) },
    body,
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json()) as T & { error?: { message?: string } };
  if (!response.ok) throw new Error(`Stripe ${path} failed: ${data.error?.message ?? response.status}`);
  return data;
}

/** Checkout Session parameters for one gift (form-encoded, as Stripe's API expects). */
export function sessionParams(request: PaymentRequest): URLSearchParams {
  const isMonthly = request.frequency === "monthly";
  const params = new URLSearchParams({
    mode: isMonthly ? "subscription" : "payment",
    success_url: request.returnUrl,
    cancel_url: request.returnUrl,
    client_reference_id: request.reference,
    "metadata[reference]": request.reference,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": request.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(request.amountMinor),
    "line_items[0][price_data][product_data][name]": request.description,
  });
  if (isMonthly) {
    params.set("line_items[0][price_data][recurring][interval]", "month");
    // Later invoices carry this, so a renewal can be matched to the gift even if events arrive out of order.
    params.set("subscription_data[metadata][reference]", request.reference);
  } else {
    params.set("submit_type", "donate");
    params.set("payment_intent_data[metadata][reference]", request.reference);
  }
  if (request.email) params.set("customer_email", request.email);
  return params;
}

function statusOf(session: Session, eventType?: string): ProviderStatus {
  if (session.payment_status === "paid") return "succeeded";
  if (session.status === "expired") return "failed";
  if (eventType === "checkout.session.async_payment_failed") return "failed";
  return "pending";
}

export function stripeProvider(config: StripeConfig): PaymentProvider {
  return {
    name: "stripe",
    method: "card",
    isTest: config.isTest,
    async initiate(request) {
      const session = await stripeApi<Session>(config, "/checkout/sessions", sessionParams(request));
      if (!session.url) throw new Error("Stripe returned no Checkout URL");
      return { providerReference: session.id, next: { type: "redirect", url: session.url } };
    },
    async checkStatus(sessionId, eventType) {
      return statusOf(await stripeApi<Session>(config, `/checkout/sessions/${encodeURIComponent(sessionId)}`), eventType);
    },
  };
}

/** The Checkout page to send a donor back to, while their session is still open. */
export async function openCheckoutUrl(config: StripeConfig, sessionId: string): Promise<string | null> {
  const session = await stripeApi<Session>(config, `/checkout/sessions/${encodeURIComponent(sessionId)}`).catch(() => null);
  return session?.status === "open" ? session.url : null;
}

/**
 * Checks the `Stripe-Signature` header (HMAC-SHA256 of "timestamp.body" with the endpoint secret).
 * Rejects messages older than five minutes so a captured webhook can't be replayed.
 */
export function verifyStripeSignature(rawBody: Buffer, header: string | undefined, secret: string, now = Date.now()): boolean {
  if (!header) return false;
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || signatures.length === 0 || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${timestamp}.${rawBody.toString("utf8")}`).digest("hex"));
  return signatures.some((signature) => signature.length === expected.length && timingSafeEqual(Buffer.from(signature), expected));
}
