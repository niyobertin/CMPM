import type { TextOverrides } from "@cmp/shared/texts";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import type { Brand } from "@cmp/shared/region";
import { cache } from "react";
import { getBrand } from "@/lib/region";
import { api, hasApi } from "@/lib/api";
import { isLocale, type Locale } from "./config";
import type { Dictionary } from "./dictionaries/en";

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en").then((m) => m.en),
  fr: () => import("./dictionaries/fr").then((m) => m.fr),
  sw: () => import("./dictionaries/sw").then((m) => m.sw),
  rw: () => import("./dictionaries/rw").then((m) => m.rw),
};

export const textsTag = "texts";

/** The current locale, read from the `[lang]` root segment. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!value || !isLocale(value)) notFound();
  return value;
}

/** Page texts edited in the dashboard (cached until an editor saves). */
async function getTextOverrides(): Promise<TextOverrides> {
  "use cache";
  cacheTag(textsTag);
  cacheLife("days");
  if (!hasApi()) return {};
  return api<TextOverrides>("/texts").catch(() => ({}));
}

/** Returns a copy of `dictionary` with the edited texts for `locale` applied. */
export function applyTexts(dictionary: Dictionary, overrides: TextOverrides, locale: Locale): Dictionary {
  const copy = structuredClone(dictionary) as unknown as Record<string, unknown>;
  for (const [path, values] of Object.entries(overrides)) {
    const text = values[locale];
    if (!text) continue;
    const parts = path.split(".");
    const parent = parts.slice(0, -1).reduce<Record<string, unknown> | undefined>((node, part) => node?.[part] as Record<string, unknown> | undefined, copy);
    if (parent && typeof parent[parts.at(-1)!] === "string") parent[parts.at(-1)!] = text;
  }
  return copy as unknown as Dictionary;
}

/** Fills the organisation-name placeholders ({org}, {orgAbbr}) in every string with the visitor's regional brand. */
export function applyBrand(dictionary: Dictionary, brand: Brand): Dictionary {
  const fill = (value: unknown): unknown => {
    if (typeof value === "string") return value.replaceAll("{org}", brand.name).replaceAll("{orgAbbr}", brand.abbreviation);
    if (Array.isArray(value)) return value.map(fill);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, fill(child)]));
    return value;
  };
  return fill(dictionary) as Dictionary;
}

/** UI strings for the current locale and region, including dashboard edits. Server Components only; built once per request. */
export const getDictionary = cache(async (): Promise<Dictionary> => {
  const [locale, brand] = await Promise.all([getLocale(), getBrand()]);
  const [base, overrides] = await Promise.all([loaders[locale](), getTextOverrides()]);
  return applyBrand(applyTexts(base, overrides, locale), brand);
});

/** Built-in (unedited) strings for every language, for the dashboard's page-texts editor. */
export async function getBaseDictionaries(): Promise<Record<Locale, Dictionary>> {
  const [en, fr, sw, rw] = await Promise.all([loaders.en(), loaders.fr(), loaders.sw(), loaders.rw()]);
  return { en, fr, sw, rw };
}

export async function getEditedTexts(): Promise<TextOverrides> {
  return hasApi() ? api<TextOverrides>("/texts") : {};
}

export type { Dictionary };
