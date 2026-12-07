import { randomUUID } from "node:crypto";
import type { PaymentProvider, ProviderStatus } from "./types";

/**
 * MTN Mobile Money — Collection API ("request to pay").
 * Configure with MTN_MOMO_* environment variables (see docs/donations.md).
 * TODO(provider): verify end to end against the MTN sandbox once the Ministry's
 * subscription key and API user are issued (CMPM-7).
 */
type MtnConfig = {
  baseUrl: string;
  subscriptionKey: string;
  apiUser: string;
  apiKey: string;
  targetEnvironment: string;
  callbackUrl?: string;
};

export function mtnConfigFromEnv(): MtnConfig | null {
  const { MTN_MOMO_BASE_URL, MTN_MOMO_SUBSCRIPTION_KEY, MTN_MOMO_API_USER, MTN_MOMO_API_KEY, MTN_MOMO_TARGET_ENV, API_PUBLIC_URL } = process.env;
  if (!MTN_MOMO_SUBSCRIPTION_KEY || !MTN_MOMO_API_USER || !MTN_MOMO_API_KEY) return null;
  return {
    baseUrl: MTN_MOMO_BASE_URL || "https://sandbox.momodeveloper.mtn.com",
    subscriptionKey: MTN_MOMO_SUBSCRIPTION_KEY,
    apiUser: MTN_MOMO_API_USER,
    apiKey: MTN_MOMO_API_KEY,
    targetEnvironment: MTN_MOMO_TARGET_ENV || "sandbox",
    callbackUrl: API_PUBLIC_URL ? `${API_PUBLIC_URL}/api/v1/payments/mtn_momo/callback` : undefined,
  };
}

async function accessToken(config: MtnConfig): Promise<string> {
  const response = await fetch(`${config.baseUrl}/collection/token/`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.apiUser}:${config.apiKey}`).toString("base64")}`,
      "Ocp-Apim-Subscription-Key": config.subscriptionKey,
    },
  });
  if (!response.ok) throw new Error(`MTN token request failed (${response.status})`);
  return ((await response.json()) as { access_token: string }).access_token;
}

async function headers(config: MtnConfig): Promise<Record<string, string>> {
  return {
    Authorization: `Bearer ${await accessToken(config)}`,
    "Ocp-Apim-Subscription-Key": config.subscriptionKey,
    "X-Target-Environment": config.targetEnvironment,
    "Content-Type": "application/json",
  };
}

const statusMap: Record<string, ProviderStatus> = { SUCCESSFUL: "succeeded", FAILED: "failed", REJECTED: "failed", TIMEOUT: "failed", PENDING: "pending" };

export function mtnMomoProvider(config: MtnConfig): PaymentProvider {
  return {
    name: "mtn_momo",
    method: "mtn_momo",
    isTest: config.targetEnvironment === "sandbox",
    async initiate(request) {
      const referenceId = randomUUID();
      const response = await fetch(`${config.baseUrl}/collection/v1_0/requesttopay`, {
        method: "POST",
        headers: {
          ...(await headers(config)),
          "X-Reference-Id": referenceId,
          ...(config.callbackUrl ? { "X-Callback-Url": config.callbackUrl } : {}),
        },
        body: JSON.stringify({
          amount: String(request.amountMinor),
          currency: config.targetEnvironment === "sandbox" ? "EUR" : request.currency,
          externalId: request.reference,
          payer: { partyIdType: "MSISDN", partyId: request.phone },
          payerMessage: request.description.slice(0, 160),
          payeeNote: request.reference,
        }),
      });
      if (response.status !== 202) throw new Error(`MTN request to pay failed (${response.status})`);
      return { providerReference: referenceId, next: { type: "approve_on_phone" } };
    },
    async checkStatus(providerReference) {
      const response = await fetch(`${config.baseUrl}/collection/v1_0/requesttopay/${providerReference}`, { headers: await headers(config) });
      if (!response.ok) return "pending";
      const body = (await response.json()) as { status?: string };
      return statusMap[body.status ?? "PENDING"] ?? "pending";
    },
  };
}
