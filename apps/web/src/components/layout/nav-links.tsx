"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

export type NavLink = { href: string; label: string };

/** True when `pathname` (with locale) is inside `href` (without locale). */
export function isActivePath(pathname: string, href: string): boolean {
  const path = pathname.replace(/^\/[^/]+/, "") || "/";
  return href === "/" ? path === "/" : path.startsWith(href);
}

/** Desktop navigation with an animated underline under the active link. */
export function NavLinks({ links, className }: { links: NavLink[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={cn("items-center", className)}>
      {links.map((link) => {
        const isActive = isActivePath(pathname, link.href);
        return (
          <LocalizedLink
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              // Compact padding so eight links fit on one line at 1280px in every language.
              "relative rounded-md px-1.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
              isActive ? "text-brand-700" : "text-ink-800 hover:text-brand-700",
            )}
          >
            {link.label}
            {isActive && (
              <motion.span layoutId="nav-underline" className="absolute inset-x-1.5 -bottom-0.5 h-0.5 rounded-full bg-accent-500" />
            )}
          </LocalizedLink>
        );
      })}
    </nav>
  );
}
