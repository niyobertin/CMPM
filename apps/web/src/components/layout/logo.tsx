import Image from "next/image";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

type LogoProps = {
  className?: string;
  /** "light" uses white lettering for dark backgrounds such as the footer. */
  tone?: "dark" | "light";
};

/** The Comfort My People logo (transparent background), linking home. */
export function Logo({ className, tone = "dark" }: LogoProps) {
  const src = tone === "light" ? siteConfig.logoLight : siteConfig.logo;
  return (
    <LocalizedLink href="/" aria-label={siteConfig.name} className={cn("inline-flex shrink-0 items-center", className)}>
      <Image src={src} alt={siteConfig.shortName} {...siteConfig.logoSize} priority className="h-8 w-auto sm:h-12" />
    </LocalizedLink>
  );
}
