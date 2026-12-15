import type { PaymentMethod } from "@cmp/shared/enums";
import { RWF_PER_USD } from "@cmp/shared/sponsorship";
import { momoCountries, getMomoCountry, type MomoMethod } from "@cmp/shared/donations/countries";
import { isMarketOpen, localRate } from "../momo-markets";
import { airtelConfigFromEnv, airtelMoneyProvider } from "./airtel-money";
import { mtnConfigFromEnv, mtnMomoProvider } from "./mtn-momo";
import { paypackConfigFromEnv, paypackProvider } from "./paypack";
import { simulatorProvider } from "./simulator";
import { stripeConfigFromEnv, stripeProvider } from "./stripe";
import type { PaymentProvider } from "./types";

/** Local fake payments, never in production. */
const simulatorEnabled = () => process.env.PAYMENTS_SIMULATOR === "1" && process.env.NODE_ENV !== "production";

/**
 * The provider that handles `method` for a payer in `country` (Rwanda when omitted), or null when it isn't configured yet.
 * Cards go through Stripe Checkout. Rwandan mobile money goes through Paypack when it is configured
 * (MTN and Airtel in one account); otherwise the direct MTN/Airtel adapters, otherwise the development simulator.
 * Mobile money elsewhere always uses the direct adapters, and only in countries the operator switched on.
 */
export function getProvider(method: PaymentMethod, country = "RW"): PaymentProvider | null {
  if (method === "card") {
    const stripe = stripeConfigFromEnv();
    return stripe ? stripeProvider(stripe) : simulatorEnabled() ? simulatorProvider(method) : null;
  }
  const market = getMomoCountry(country);
  if (!market?.providers.includes(method)) return null;
  if (market.code === "RW") {
    const paypack = paypackConfigFromEnv();
    if (paypack) return paypackProvider(paypack, method);
  } else if (!isMarketOpen(market)) return null;
  return directProvider(method) ?? (simulatorEnabled() ? simulatorProvider(method) : null);
}

/** The direct MTN / Airtel adapter, when its credentials are set. */
function directProvider(method: MomoMethod): PaymentProvider | null {
  if (method === "mtn_momo") {
    const config = mtnConfigFromEnv();
    return config ? mtnMomoProvider(config) : null;
  }
  const config = airtelConfigFromEnv();
  return config ? airtelMoneyProvider(config) : null;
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
  if (name === "mtn_momo" || name === "airtel_money") return directProvider(name);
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

/** Per country, the mobile money methods donors can use right now (empty when none is switched on there). */
export function momoCountryMethods(): { code: string; methods: MomoMethod[]; currency: string; /** Local currency units per US dollar, to show donors about what their phone will ask for. */ rate: number | null }[] {
  return momoCountries.map((country) => ({
    code: country.code,
    methods: country.providers.filter((method) => getProvider(method, country.code) !== null),
    currency: country.currency,
    rate: country.code === "RW" ? RWF_PER_USD : localRate(country.currency),
  }));
}

export type { PaymentProvider };
