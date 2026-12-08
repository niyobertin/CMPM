import { defaultLocale, type Locale } from "./locales";

/** Text in up to four languages. At least one is filled; English is the preferred fallback. */
export type LocalizedText = { en: string } & Partial<Record<Exclude<Locale, "en">, string>>;

/** An image with translated alt text. */
export type LocalizedPhoto = { src: string; alt: LocalizedText };

/** Wraps English-only text (used by seed content). */
export function L(en: string): LocalizedText {
  return { en };
}

/** The first language that has text: English first, then the others. */
export function primaryText(text: LocalizedText | undefined): string {
  if (!text) return "";
  const values = [text[defaultLocale], ...Object.values(text)];
  return values.find((value) => value?.trim())?.trim() ?? "";
}

/** The text for `locale`, falling back to English, then to any language that has it. */
export function pick(text: LocalizedText | undefined, locale: Locale): string {
  return text?.[locale]?.trim() || primaryText(text);
}

/** True when the value is rich text (HTML from the editor) rather than plain paragraphs. */
export function isRichText(text: string): boolean {
  return /^\s*<(p|h[1-6]|ul|ol|blockquote|figure)[\s>]/i.test(text);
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
