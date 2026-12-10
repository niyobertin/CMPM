"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import type { NavLink } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { isActivePath } from "@/lib/nav";
import { LocalizedLink } from "@/components/ui/localized-link";
import { NavDropdown } from "./nav-dropdown";

export type { NavLink };
export { isActivePath };

/** Desktop navigation with animated underlines and submenus for grouped links. */
export function NavLinks({ links, className }: { links: NavLink[]; className?: string }) {
  return (
    <nav aria-label="Main" className={cn("items-center gap-1", className)}>
      {links.map((link) =>
        link.children?.length ? (
          <NavDropdown key={link.href} link={link} />
        ) : (
          <NavItem key={link.href} link={link} />
        ),
      )}
    </nav>
  );
}

function NavItem({ link }: { link: NavLink }) {
  const pathname = usePathname();
  const isActive = isActivePath(pathname, link.href);
  return (
    <LocalizedLink
      href={link.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "relative rounded-md px-3 py-2 text-base font-medium transition-colors",
        isActive
          ? "text-brand-700 over-hero:text-white"
          : "text-ink-900 hover:text-brand-600 over-hero:text-white/85 over-hero:hover:text-white",
      )}
    >
      {link.label}
      {isActive && (
        <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-accent-500" />
      )}
    </LocalizedLink>
  );
}
