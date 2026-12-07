import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLocale, type Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en").then((m) => m.en),
  fr: () => import("./dictionaries/fr").then((m) => m.fr),
  sw: () => import("./dictionaries/sw").then((m) => m.sw),
  rw: () => import("./dictionaries/rw").then((m) => m.rw),
};

/** The current locale, read from the `[lang]` root segment. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!value || !isLocale(value)) notFound();
  return value;
}

/** UI strings for the current locale. Server Components only. */
export async function getDictionary(): Promise<Dictionary> {
  return loaders[await getLocale()]();
}

export type { Dictionary };
