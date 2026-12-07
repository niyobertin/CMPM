import Image from "next/image";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

/** The CMP Ministries logo (transparent background), linking home. */
export function Logo({ className }: { className?: string }) {
  return (
    <LocalizedLink href="/" aria-label={siteConfig.name} className={cn("inline-flex shrink-0 items-center", className)}>
      <Image src={siteConfig.logo} alt={siteConfig.shortName} width={852} height={544} priority className="h-12 w-auto sm:h-14" />
    </LocalizedLink>
  );
}
