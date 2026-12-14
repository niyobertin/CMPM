"use client";

import { motion } from "motion/react";
import { usePathname } from "next/navigation";
import { isMenu, type NavLink, type NavMenu } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { NavDropdown } from "./nav-dropdown";

export type { NavLink };

/** True when `pathname` (with locale) is inside `href` (without locale). */
export function isActivePath(pathname: string, href: string): boolean {
  const path = pathname.replace(/^\/[^/]+/, "") || "/";
  return href === "/" ? path === "/" : path.startsWith(href);
}

const itemClass = "relative rounded-md px-2.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors";
const underline = <motion.span layoutId="nav-underline" className="absolute inset-x-2.5 -bottom-0.5 h-0.5 rounded-full bg-accent-500" />;

/** Desktop navigation: plain links and dropdown groups, with an animated underline under the active one. */
export function NavLinks({ entries, className }: { entries: (NavLink | NavMenu)[]; className?: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className={cn("items-center gap-1", className)}>
      {entries.map((entry) =>
        isMenu(entry) ? (
          <NavDropdown key={entry.label} menu={entry} triggerClass={itemClass} underline={underline} />
        ) : (
          <TopLink key={entry.href} link={entry} active={isActivePath(pathname, entry.href)} />
        ),
      )}
    </nav>
  );
}

function TopLink({ link, active }: { link: NavLink; active: boolean }) {
  return (
    <LocalizedLink href={link.href} aria-current={active ? "page" : undefined} className={cn(itemClass, active ? "text-brand-700" : "text-ink-800 hover:text-brand-700")}>
      {link.label}
      {active && underline}
    </LocalizedLink>
  );
}
