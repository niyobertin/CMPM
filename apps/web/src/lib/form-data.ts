import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

export function readText(formData: FormData, name: string, max = 5_000): string {
  return String(formData.get(name) ?? "").trim().slice(0, max);
}

export function readLocale(formData: FormData): Locale {
  const value = readText(formData, "locale", 5);
  return isLocale(value) ? value : defaultLocale;
}

/** True when the hidden honeypot field was filled in (a bot). */
export function isBot(formData: FormData): boolean {
  return readText(formData, "company").length > 0;
}

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
