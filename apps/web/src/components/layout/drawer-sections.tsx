"use client";

import { motion } from "motion/react";
import type { HeaderMenuLink, HeaderNavEntry } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { duration, ease } from "@/components/motion/tokens";
import { NavIcon } from "./nav-icon";
import { isActivePath } from "./nav-links";

type DrawerSectionsProps = { entries: HeaderNavEntry[]; pathname: string; label: string };

/** Mobile menu: each header group as a labelled section, direct links on their own. */
export function DrawerSections({ entries, pathname, label }: DrawerSectionsProps) {
  return (
    <nav aria-label={label} className="flex flex-col gap-6">
      {entries.map((entry, index) => (
        <motion.div
          key={entry.kind === "group" ? entry.id : entry.href}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 + index * 0.06, duration: duration.base, ease: ease.out }}
        >
          {entry.kind === "group" ? (
            <DrawerGroup label={entry.label} items={entry.items} pathname={pathname} />
          ) : (
            <DrawerLink href={entry.href} label={entry.label} icon={entry.icon} isActive={isActivePath(pathname, entry.href)} />
          )}
        </motion.div>
      ))}
    </nav>
  );
}

type DrawerGroupProps = { label: string; items: HeaderMenuLink[]; pathname: string };

function DrawerGroup({ label, items, pathname }: DrawerGroupProps) {
  return (
    <section>
      <h2 className="mb-1 px-3 text-xs font-semibold tracking-wider text-ink-500 uppercase">{label}</h2>
      <ul className="flex flex-col">
        {items.map((item) => (
          <li key={item.href}>
            <DrawerLink {...item} isActive={isActivePath(pathname, item.href)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

type DrawerLinkProps = { href: string; label: string; icon?: HeaderMenuLink["icon"]; isActive: boolean };

function DrawerLink({ href, label, icon, isActive }: DrawerLinkProps) {
  return (
    <LocalizedLink
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-base font-semibold",
        "focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none",
        isActive ? "bg-brand-50 text-brand-700" : "text-ink-900 hover:bg-ink-50",
      )}
    >
      {icon && <NavIcon name={icon} className={isActive ? "text-brand-700" : "text-ink-600"} />}
      {label}
    </LocalizedLink>
  );
}
