import Image from "next/image";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

/** The CMPI logo (transparent background), linking home. Shown white over a hero photo and on the dark footer. */
export function Logo({ className, isWhite = false }: { className?: string; isWhite?: boolean }) {
  return (
    <LocalizedLink href="/" aria-label={siteConfig.name} className={cn("inline-flex shrink-0 items-center", className)}>
      <Image src={siteConfig.logo} alt={siteConfig.shortName} {...siteConfig.logoSize} priority className={cn("h-9 w-auto transition-[filter] duration-300 sm:h-11 over-hero:brightness-0 over-hero:invert", isWhite && "brightness-0 invert")} />
    </LocalizedLink>
  );
}
