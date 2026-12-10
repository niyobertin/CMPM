import Image from "next/image";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

type LogoProps = {
  className?: string;
  /** "light" uses white lettering for dark backgrounds such as the footer. */
  tone?: "dark" | "light";
};

/** The CMPI logo (transparent background), linking home. Shown white while the header floats over a hero photo. */
export function Logo({ className, tone = "dark" }: LogoProps) {
  const src = tone === "light" ? siteConfig.logoLight : siteConfig.logo;
  return (
    <LocalizedLink href="/" aria-label={siteConfig.name} className={cn("inline-flex shrink-0 items-center", className)}>
      <Image src={src} alt={siteConfig.shortName} {...siteConfig.logoSize} priority className="h-9 w-auto transition-[filter] duration-300 sm:h-11 over-hero:brightness-0 over-hero:invert" />
    </LocalizedLink>
  );
}
