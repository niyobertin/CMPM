export const locales = ["en", "fr", "sw", "rw"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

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

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
