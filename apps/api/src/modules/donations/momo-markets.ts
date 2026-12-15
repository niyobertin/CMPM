import { getMomoCountry, momoCountries, type MomoCountry, type MomoMethod } from "@cmp/shared/donations/countries";
import { rwfFromUsdCents } from "@cmp/shared/sponsorship";

/**
 * Mobile money outside Rwanda is switched on per country by the operator (docs/payments-and-sms.md):
 *   MOMO_COUNTRIES   e.g. "UG,KE"          the countries the configured MTN / Airtel accounts may collect in
 *   MOMO_USD_RATES   e.g. "UGX=3700,KES=129"  local currency units per US dollar, for the charge amount
 * A country without both stays unavailable, so a gift is never charged at a rate nobody confirmed.
 */
export function enabledCountryCodes(): Set<string> {
  return new Set((process.env.MOMO_COUNTRIES ?? "").split(",").map((code) => code.trim().toUpperCase()).filter(Boolean));
}

export function localRate(currency: string): number | null {
  for (const part of (process.env.MOMO_USD_RATES ?? "").split(",")) {
    const [code, value] = part.split("=").map((piece) => piece.trim());
    const rate = Number(value);
    if (code?.toUpperCase() === currency && Number.isFinite(rate) && rate > 0) return rate;
  }
  return null;
}

/** The simulator charges nothing real, so every country works with a stand-in rate. */
const simulated = () => process.env.PAYMENTS_SIMULATOR === "1" && process.env.NODE_ENV !== "production";

/** True when mobile money may be collected in this (non-Rwanda) country: switched on and a rate is known. */
export function isMarketOpen(country: MomoCountry): boolean {
  if (simulated()) return true;
  return enabledCountryCodes().has(country.code) && localRate(country.currency) !== null;
}

/** What the provider charges, in the country's own currency (whole units). Rwanda keeps the published RWF rate. */
export function chargeInLocalCurrency(country: MomoCountry, usdCents: number): { amountMinor: number; currency: string } | null {
  if (country.code === "RW") return { amountMinor: rwfFromUsdCents(usdCents), currency: "RWF" };
  const rate = localRate(country.currency) ?? (simulated() ? 1 : null);
  return rate ? { amountMinor: Math.max(1, Math.round((usdCents / 100) * rate)), currency: country.currency } : null;
}

export { getMomoCountry, momoCountries };
export type { MomoMethod };
