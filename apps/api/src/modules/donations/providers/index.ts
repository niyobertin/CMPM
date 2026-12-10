import type { PaymentMethod } from "@cmp/shared/enums";
import { airtelConfigFromEnv, airtelMoneyProvider } from "./airtel-money";
import { mtnConfigFromEnv, mtnMomoProvider } from "./mtn-momo";
import { paypackConfigFromEnv, paypackProvider } from "./paypack";
import { simulatorProvider } from "./simulator";
import { stripeConfigFromEnv, stripeProvider } from "./stripe";
import type { PaymentProvider } from "./types";

/** Local fake payments, never in production. */
const simulatorEnabled = () => process.env.PAYMENTS_SIMULATOR === "1" && process.env.NODE_ENV !== "production";

/**
 * The provider that handles `method`, or null when it isn't configured yet.
 * Cards go through Stripe Checkout. Mobile money goes through Paypack when it is configured
 * (MTN and Airtel in one account); otherwise the direct MTN/Airtel adapters, otherwise the
 * development simulator.
 */
export function getProvider(method: PaymentMethod): PaymentProvider | null {
  if (method === "card") {
    const stripe = stripeConfigFromEnv();
    return stripe ? stripeProvider(stripe) : simulatorEnabled() ? simulatorProvider(method) : null;
  }
  const paypack = paypackConfigFromEnv();
  if (paypack) return paypackProvider(paypack, method);
  if (method === "mtn_momo") {
    const config = mtnConfigFromEnv();
    return config ? mtnMomoProvider(config) : simulatorEnabled() ? simulatorProvider(method) : null;
  }
  const config = airtelConfigFromEnv();
  return config ? airtelMoneyProvider(config) : simulatorEnabled() ? simulatorProvider(method) : null;
}

/** The provider that created a donation (by its stored name), to check its status. */
export function providerByName(name: string): PaymentProvider | null {
  if (name.startsWith("simulator_")) return simulatorEnabled() ? simulatorProvider(name.replace("simulator_", "") as PaymentMethod) : null;
  if (name === "paypack") {
    const config = paypackConfigFromEnv();
    return config ? paypackProvider(config, "mtn_momo") : null;
  }
  if (name === "stripe") {
    const config = stripeConfigFromEnv();
    return config ? stripeProvider(config) : null;
  }
  if (name === "mtn_momo") return getProvider("mtn_momo");
  if (name === "airtel_money") return getProvider("airtel_money");
  return null;
}

/** Methods donors can choose right now. */
export function enabledMethods(): PaymentMethod[] {
  const methods: PaymentMethod[] = [];
  if (stripeConfigFromEnv() || simulatorEnabled()) methods.push("card");
  const paypack = Boolean(paypackConfigFromEnv());
  if (paypack || mtnConfigFromEnv() || simulatorEnabled()) methods.push("mtn_momo");
  if (paypack || airtelConfigFromEnv() || simulatorEnabled()) methods.push("airtel_money");
  return methods;
}

export type { PaymentProvider };
