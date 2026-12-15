import { countryCookie, geoCookie, regionCookie } from "@cmp/shared/region";
import { countryForTimeZone, defaultMomoCountry, getMomoCountry } from "@cmp/shared/donations/countries";

function cookie(name: string): string | undefined {
  return document.cookie.split("; ").find((part) => part.startsWith(`${name}=`))?.split("=")[1];
}

/**
 * The mobile money country to start the payment form on (browser only). In order: the country the server
 * detected from the visitor's connection (`cmp_geo`), the browser's time zone, the browser's language region,
 * the Rwanda region choice, then Rwanda. Countries without mobile money fall through to the next hint.
 */
export function detectMomoCountry(): string {
  const hints = [cookie(countryCookie), cookie(geoCookie), countryForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone), navigator.language.split("-")[1], cookie(regionCookie) === "rwanda" ? "RW" : undefined];
  return hints.map((hint) => getMomoCountry(hint)?.code).find(Boolean) ?? defaultMomoCountry;
}
