import { defaultLocale, type Locale } from "@/i18n/config";

/** Text in up to four languages. English is required and is the fallback. */
export type LocalizedText = { en: string } & Partial<Record<Exclude<Locale, "en">, string>>;

/** An image with translated alt text. */
export type LocalizedPhoto = { src: string; alt: LocalizedText };

/** Wraps English-only text (used by seed content). */
export function L(en: string): LocalizedText {
  return { en };
}

/** The text for `locale`, falling back to English when it is missing. */
export function pick(text: LocalizedText | undefined, locale: Locale): string {
  return text?.[locale]?.trim() || text?.[defaultLocale] || "";
}

/** Splits multi-paragraph text on blank lines. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** True when every locale has a value. */
export function isFullyTranslated(text: LocalizedText | undefined, locales: readonly Locale[]): boolean {
  return locales.every((locale) => Boolean(text?.[locale]?.trim()));
}
