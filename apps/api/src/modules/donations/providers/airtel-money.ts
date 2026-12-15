import { randomUUID } from "node:crypto";
import { getMomoCountry } from "@cmp/shared/donations/countries";
import type { PaymentProvider, ProviderStatus } from "./types";

/**
 * Airtel Money — Collection API (USSD push).
 * Configure with AIRTEL_* environment variables (see docs/donations.md).
 * TODO(provider): verify end to end against the Airtel sandbox once the merchant
 * client id/secret are issued (CMPM-8).
 */
type AirtelConfig = { baseUrl: string; clientId: string; clientSecret: string; isSandbox: boolean };

export function airtelConfigFromEnv(): AirtelConfig | null {
  const { AIRTEL_BASE_URL, AIRTEL_CLIENT_ID, AIRTEL_CLIENT_SECRET } = process.env;
  if (!AIRTEL_CLIENT_ID || !AIRTEL_CLIENT_SECRET) return null;
  const baseUrl = AIRTEL_BASE_URL || "https://openapiuat.airtel.africa";
  return { baseUrl, clientId: AIRTEL_CLIENT_ID, clientSecret: AIRTEL_CLIENT_SECRET, isSandbox: baseUrl.includes("uat") };
}

/** Airtel names the country and currency on every request, so one merchant account serves each country it is enabled for. */
async function headers(config: AirtelConfig, country = "RW", currency = "RWF"): Promise<Record<string, string>> {
  const response = await fetch(`${config.baseUrl}/auth/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: config.clientId, client_secret: config.clientSecret, grant_type: "client_credentials" }),
  });
  if (!response.ok) throw new Error(`Airtel token request failed (${response.status})`);
  const { access_token } = (await response.json()) as { access_token: string };
  return { Authorization: `Bearer ${access_token}`, "Content-Type": "application/json", "X-Country": country, "X-Currency": currency };
}

/** TS = success, TF = failed, TA/TIP = in progress. */
const statusMap: Record<string, ProviderStatus> = { TS: "succeeded", TF: "failed", TE: "failed", TA: "pending", TIP: "pending" };

export function airtelMoneyProvider(config: AirtelConfig): PaymentProvider {
  return {
    name: "airtel_money",
    method: "airtel_money",
    isTest: config.isSandbox,
    async initiate(request) {
      const transactionId = randomUUID().replace(/-/g, "").slice(0, 20);
      const country = request.country ?? "RW";
      const dial = getMomoCountry(country)?.dial ?? "250";
      const response = await fetch(`${config.baseUrl}/merchant/v1/payments/`, {
        method: "POST",
        headers: await headers(config, country, request.currency),
        body: JSON.stringify({
          reference: request.reference,
          subscriber: { country, currency: request.currency, msisdn: request.phone?.replace(new RegExp(`^${dial}`), "") },
          transaction: { amount: request.amountMinor, country, currency: request.currency, id: transactionId },
        }),
      });
      if (!response.ok) throw new Error(`Airtel payment request failed (${response.status})`);
      return { providerReference: transactionId, next: { type: "approve_on_phone" } };
    },
    async checkStatus(providerReference, _eventType, country) {
      const market = getMomoCountry(country) ?? getMomoCountry("RW")!;
      const response = await fetch(`${config.baseUrl}/standard/v1/payments/${providerReference}`, { headers: await headers(config, market.code, market.currency) });
      if (!response.ok) return "pending";
      const body = (await response.json()) as { data?: { transaction?: { status?: string } } };
      return statusMap[body.data?.transaction?.status ?? "TIP"] ?? "pending";
    },
  };
}
