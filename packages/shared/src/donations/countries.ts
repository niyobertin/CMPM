/**
 * Countries where donors can pay with mobile money, with what the payment form needs for each:
 * flag, dial code, how local numbers look and which of MTN / Airtel serve it. Safe for the browser.
 * Which of these are switched on right now is decided by the API (`/donations/momo-countries`).
 */
import type { PaymentMethod } from "../enums";

export type MomoMethod = Exclude<PaymentMethod, "card">;

export type MomoCountry = {
  /** ISO 3166-1 alpha-2. */
  code: string;
  name: string;
  /** Emoji flag; devices without flag fonts show the two letters instead. */
  flag: string;
  /** Digits only, without "+". */
  dial: string;
  /** National number without the leading 0, as digits. */
  national: RegExp;
  /** An example the donor can copy the shape of (local format, with the leading 0). */
  example: string;
  /** Local currency charged by the provider. */
  currency: string;
  providers: MomoMethod[];
};

export const momoCountries: MomoCountry[] = [
  { code: "RW", name: "Rwanda", flag: "🇷🇼", dial: "250", national: /^7[2389]\d{7}$/, example: "078 123 4567", currency: "RWF", providers: ["mtn_momo", "airtel_money"] },
  { code: "UG", name: "Uganda", flag: "🇺🇬", dial: "256", national: /^7[0-9]\d{7}$/, example: "077 123 4567", currency: "UGX", providers: ["mtn_momo", "airtel_money"] },
  { code: "KE", name: "Kenya", flag: "🇰🇪", dial: "254", national: /^[71]\d{8}$/, example: "0733 123 456", currency: "KES", providers: ["airtel_money"] },
  { code: "TZ", name: "Tanzania", flag: "🇹🇿", dial: "255", national: /^[67]\d{8}$/, example: "0683 123 456", currency: "TZS", providers: ["airtel_money"] },
  { code: "ZM", name: "Zambia", flag: "🇿🇲", dial: "260", national: /^[79]\d{8}$/, example: "097 123 4567", currency: "ZMW", providers: ["mtn_momo", "airtel_money"] },
  { code: "GH", name: "Ghana", flag: "🇬🇭", dial: "233", national: /^[2-5]\d{8}$/, example: "024 123 4567", currency: "GHS", providers: ["mtn_momo", "airtel_money"] },
  { code: "CD", name: "DR Congo", flag: "🇨🇩", dial: "243", national: /^[89]\d{8}$/, example: "099 123 4567", currency: "CDF", providers: ["airtel_money"] },
  { code: "MW", name: "Malawi", flag: "🇲🇼", dial: "265", national: /^[89]\d{8}$/, example: "099 123 4567", currency: "MWK", providers: ["airtel_money"] },
];

export const defaultMomoCountry = "RW";

export const momoCountryCodes = momoCountries.map((country) => country.code) as [string, ...string[]];

export function getMomoCountry(code: string | null | undefined): MomoCountry | undefined {
  const upper = code?.toUpperCase();
  return momoCountries.find((country) => country.code === upper);
}

/** The national part of a number typed as "0781…", "+250 781…" or "250781…" (digits only), or null when it has no usable digits. */
export function nationalDigits(country: MomoCountry, input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (!digits) return null;
  const local = digits.startsWith(country.dial) && digits.length > country.dial.length + 6 ? digits.slice(country.dial.length) : digits.replace(/^0+/, "");
  return local || null;
}

export type PhoneCheck = { ok: true; msisdn: string } | { ok: false };

/**
 * Checks a mobile money number against the country's number format. Numbers can move between networks,
 * so the network is not guessed from the digits. The result is the full number with the dial code and no "+",
 * e.g. "250781234567".
 */
export function checkMomoPhone(countryCode: string | null | undefined, input: string): PhoneCheck {
  const country = getMomoCountry(countryCode);
  const local = country ? nationalDigits(country, input) : null;
  if (!country || !local || !country.national.test(local)) return { ok: false };
  return { ok: true, msisdn: `${country.dial}${local}` };
}

/** Which mobile money networks serve a country. */
export const providersFor = (code: string | null | undefined): MomoMethod[] => getMomoCountry(code)?.providers ?? [];

/** Maps a detected two-letter country to a supported one, or the default (Rwanda). */
export const momoCountryFor = (detected: string | null | undefined): string => getMomoCountry(detected)?.code ?? defaultMomoCountry;

/** What the API says about a country right now: which networks work there and the local rate. */
export type MomoCountryStatus = { code: string; methods: MomoMethod[]; currency: string; /** Local currency units per US dollar, when known. */ rate: number | null };

/** Time zones of the supported countries, used to guess where a donor is when the server couldn't say. */
const zoneCountries: Record<string, string> = {
  "Africa/Kigali": "RW",
  "Africa/Kampala": "UG",
  "Africa/Nairobi": "KE",
  "Africa/Dar_es_Salaam": "TZ",
  "Africa/Lusaka": "ZM",
  "Africa/Accra": "GH",
  "Africa/Kinshasa": "CD",
  "Africa/Lubumbashi": "CD",
  "Africa/Blantyre": "MW",
};

/** The supported country for a time zone name, or undefined. */
export const countryForTimeZone = (zone: string | null | undefined): string | undefined => (zone ? zoneCountries[zone] : undefined);
