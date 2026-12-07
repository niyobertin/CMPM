import type { PaymentMethod } from "@cmp/shared/enums";
import { airtelConfigFromEnv, airtelMoneyProvider } from "./airtel-money";
import { cardProvider } from "./card";
import { mtnConfigFromEnv, mtnMomoProvider } from "./mtn-momo";
import { simulatorProvider } from "./simulator";
import type { PaymentProvider } from "./types";

/** Local fake payments, never in production. */
const simulatorEnabled = () => process.env.PAYMENTS_SIMULATOR === "1" && process.env.NODE_ENV !== "production";

/** The provider that handles `method`, or null when it isn't configured yet. */
export function getProvider(method: PaymentMethod, cardDonationUrl: string): PaymentProvider | null {
  if (method === "card") return cardProvider(cardDonationUrl);
  if (method === "mtn_momo") {
    const config = mtnConfigFromEnv();
    return config ? mtnMomoProvider(config) : simulatorEnabled() ? simulatorProvider(method) : null;
  }
  const config = airtelConfigFromEnv();
  return config ? airtelMoneyProvider(config) : simulatorEnabled() ? simulatorProvider(method) : null;
}

/** The provider that created a donation (by its stored name), to check its status. */
export function providerByName(name: string, cardDonationUrl: string): PaymentProvider | null {
  if (name.startsWith("simulator_")) return simulatorEnabled() ? simulatorProvider(name.replace("simulator_", "") as PaymentMethod) : null;
  if (name === "mtn_momo") return getProvider("mtn_momo", cardDonationUrl);
  if (name === "airtel_money") return getProvider("airtel_money", cardDonationUrl);
  if (name === "paypal") return cardProvider(cardDonationUrl);
  return null;
}

/** Methods donors can choose right now. */
export function enabledMethods(): PaymentMethod[] {
  const methods: PaymentMethod[] = ["card"];
  if (mtnConfigFromEnv() || simulatorEnabled()) methods.push("mtn_momo");
  if (airtelConfigFromEnv() || simulatorEnabled()) methods.push("airtel_money");
  return methods;
}

export type { PaymentProvider };
