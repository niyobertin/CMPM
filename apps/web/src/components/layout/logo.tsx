import Image from "next/image";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { getBrand } from "@/lib/region";
import { LocalizedLink } from "@/components/ui/localized-link";

type LogoProps = {
  className?: string;
  /** "light" uses white lettering for dark backgrounds such as the footer. */
  tone?: "dark" | "light";
};

/**
 * The logo, linking home. International shows the full artwork; for the Ministry the same sun and "Comfort my people"
 * artwork is kept and the last word is set as text, so the name always matches the visitor's region.
 * Shown white while the header floats over a hero photo.
 */
export async function Logo({ className, tone = "dark" }: LogoProps) {
  const brand = await getBrand();
  const light = tone === "light";
  return (
    <LocalizedLink href="/" aria-label={brand.name} className={cn("inline-flex shrink-0 items-center", className)}>
      {brand.region === "international" ? (
        <Image src={light ? siteConfig.logoLight : siteConfig.logo} alt={brand.shortName} {...siteConfig.logoSize} sizes="200px" priority className="h-7 w-auto transition-[filter] duration-300 min-[400px]:h-9 sm:h-11 over-hero:brightness-0 over-hero:invert" />
      ) : (
        <span className="inline-flex flex-col items-start gap-0.5 transition-[filter] duration-300 over-hero:brightness-0 over-hero:invert">
          <Image src={light ? siteConfig.markLight : siteConfig.mark} alt={brand.shortName} {...siteConfig.markSize} sizes="200px" priority className="h-[1.35rem] w-auto min-[400px]:h-[1.7rem] sm:h-[2.1rem]" />
          <span aria-hidden className={cn("pl-[18%] text-[0.7rem] leading-none font-extrabold tracking-[0.42em] uppercase italic sm:text-[0.85rem]", light ? "text-white" : "text-brand-700")}>
            {brand.descriptor}
          </span>
        </span>
      )}
    </LocalizedLink>
  );
}
