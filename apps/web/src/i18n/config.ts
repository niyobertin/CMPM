import type { Locale } from "@cmp/shared/locales";

import { defaultLocale, locales } from "@cmp/shared/locales";

export { defaultLocale, isLocale, locales, type Locale } from "@cmp/shared/locales";

/**
 * The site is shown in English only for now. Set to false to switch French, Swahili and
 * Kinyarwanda back on: all four dictionaries and the dashboard's four-language editing are kept.
 */
export const englishOnly = true;

/** The languages visitors can actually reach. */
export const siteLocales: readonly Locale[] = englishOnly ? [defaultLocale] : locales;

/** Cookie that remembers the visitor's language choice. */
export const localeCookie = "NEXT_LOCALE";

/** Each language named in its own language, for the switcher. */
export const localeNames: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  sw: "Kiswahili",
  rw: "Ikinyarwanda",
};

/** BCP 47 tags used by Intl formatters. */
export const intlLocales: Record<Locale, string> = {
  en: "en-GB",
  fr: "fr-FR",
  sw: "sw-KE",
  // Node's ICU knows Kinyarwanda but browsers fall back to English, which made
  // server and client render different numbers/dates. en-RW keeps them identical.
  rw: "en-RW",
};

