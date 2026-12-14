/**
 * Donation options shown to donors. Safe for the browser: no secrets here.
 * TODO(client): confirm preset amounts, currencies and purposes with the Ministry (CMPM-4).
 */
import type { Frequency, PaymentMethod } from "../enums";
import { usdCentsFromRwf } from "../sponsorship";

export const currencies = {
  RWF: { decimals: 0, presets: [5_000, 10_000, 25_000, 50_000], min: 500, max: 50_000_000 },
  USD: { decimals: 2, presets: [25, 50, 100, 250], min: 1, max: 100_000 },
} as const;

export type Currency = keyof typeof currencies;
export const currencyCodes = Object.keys(currencies) as Currency[];

export const purposes = ["general", "student", "project", "emergency", "campaign"] as const;
export type Purpose = (typeof purposes)[number];

/**
 * What each payment method supports. Every gift is quoted in USD; mobile money
 * providers still charge in RWF, so the API converts at the published rate.
 */
export const methodCapabilities: Record<PaymentMethod, { currencies: Currency[]; frequencies: Frequency[]; needsPhone: boolean }> = {
  card: { currencies: ["RWF", "USD"], frequencies: ["once", "monthly"], needsPhone: false },
  mtn_momo: { currencies: ["RWF", "USD"], frequencies: ["once"], needsPhone: true },
  airtel_money: { currencies: ["RWF", "USD"], frequencies: ["once"], needsPhone: true },
};

/** A gift in USD cents, whatever it was paid in: RWF is converted at the published rate. */
export function usdCentsOf(amountMinor: number, currency: string): number {
  return currency === "RWF" ? usdCentsFromRwf(amountMinor) : amountMinor;
}

/** `$1,234.56` in the reader's language, for any gift amount. */
export function formatUsd(amountMinor: number, currency: string, locale = "en-GB"): string {
  return formatMoney(usdCentsOf(amountMinor, currency), "USD", locale);
}

export function toMinor(amount: number, currency: Currency): number {
  return Math.round(amount * 10 ** currencies[currency].decimals);
}

export function fromMinor(amountMinor: number, currency: string): number {
  const decimals = currency in currencies ? currencies[currency as Currency].decimals : 2;
  return amountMinor / 10 ** decimals;
}

export function formatMoney(amountMinor: number, currency: string, locale = "en-GB"): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: currency === "RWF" ? 0 : 2 }).format(
    fromMinor(amountMinor, currency),
  );
}

/** Rwanda mobile numbers: 07X XXX XXXX → 2507XXXXXXXX. Returns null when invalid. */
export function normalizeRwandaPhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local = digits.startsWith("250") ? digits.slice(3) : digits.replace(/^0/, "");
  return /^7[2389]\d{7}$/.test(local) ? `250${local}` : null;
}
