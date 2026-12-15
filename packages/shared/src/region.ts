/**
 * Regional branding: the same organisation presents itself as the Ministry to visitors in Rwanda and as
 * International everywhere else. This changes names and logos only: donations, currency, payments and
 * campaigns are identical in both regions.
 */
export const regions = ["international", "rwanda"] as const;
export type Region = (typeof regions)[number];

/** Used when the visitor's country is unknown or detection fails. */
export const defaultRegion: Region = "international";

export const isRegion = (value: unknown): value is Region => typeof value === "string" && (regions as readonly string[]).includes(value);

/** The visitor's own choice (a year); it beats automatic detection. */
export const regionCookie = "cmp_region";
/** The country the visitor picked in the country selector (a year); it beats everything else. */
export const countryCookie = "cmp_country";
/** The country detected from the visitor's IP, cached for a day so it is not re-derived on every request. */
export const geoCookie = "cmp_geo";

export type Brand = {
  region: Region;
  /** Full name, e.g. in headings, metadata and the footer. */
  name: string;
  /** Compact name for tab titles and tight spaces. */
  shortName: string;
  /** Acronym used in running text. */
  abbreviation: string;
  /** The word that differs between regions; shown under the logo mark. */
  descriptor: string;
  /** How the region appears in the selector. */
  label: string;
};

export const brands: Record<Region, Brand> = {
  international: {
    region: "international",
    name: "Comfort My People International",
    shortName: "CMP International",
    abbreviation: "CMPI",
    descriptor: "International",
    label: "International",
  },
  rwanda: {
    region: "rwanda",
    name: "Comfort My People Ministry",
    shortName: "CMP Ministry",
    abbreviation: "CMPM",
    descriptor: "Ministry",
    label: "Rwanda",
  },
};

/** The country code the hosting platform put on the request (Vercel, then Cloudflare), or null. */
export function countryFromHeaders(get: (name: string) => string | null | undefined): string | null {
  for (const name of ["x-vercel-ip-country", "cf-ipcountry"]) {
    const value = get(name)?.trim().toUpperCase();
    if (value && /^[A-Z]{2}$/.test(value) && value !== "XX" && value !== "T1") return value;
  }
  return null;
}

export const regionForCountry = (country: string | null | undefined): Region => (country?.toUpperCase() === "RW" ? "rwanda" : defaultRegion);

export type RegionChoice = { region: Region; /** Detected country to cache, when it was newly read from the request. */ country: string | null };

/** The visitor's picked country first, then a saved region choice, then the cached country, then the request's country, then International. */
export function resolveRegion(input: { savedCountry?: string | null; saved?: string | null; cachedCountry?: string | null; headerCountry?: string | null }): RegionChoice {
  const chosen = input.savedCountry && /^[A-Za-z]{2}$/.test(input.savedCountry) ? input.savedCountry : null;
  if (chosen) return { region: regionForCountry(chosen), country: null };
  if (isRegion(input.saved)) return { region: input.saved, country: null };
  const cached = input.cachedCountry && /^[A-Za-z]{2}$/.test(input.cachedCountry) ? input.cachedCountry.toUpperCase() : null;
  if (cached) return { region: regionForCountry(cached), country: null };
  return { region: regionForCountry(input.headerCountry), country: input.headerCountry ?? null };
}
