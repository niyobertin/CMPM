import type { Locale } from "@cmp/shared/locales";

export { defaultLocale, isLocale, locales, type Locale } from "@cmp/shared/locales";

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
  rw: "rw-RW",
};

