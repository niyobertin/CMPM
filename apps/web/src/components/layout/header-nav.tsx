"use client";

import { usePathname } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import type { HeaderNavEntry } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { NavDropdown } from "./nav-dropdown";
import { ActiveMark, navItemClass } from "./nav-item";
import { isActivePath } from "./nav-links";
import { useOutsidePress } from "./use-outside-press";

type HeaderNavProps = { entries: HeaderNavEntry[]; label: string; className?: string };

/** Desktop navigation: grouped dropdowns (one open at a time) and direct links. */
export function HeaderNav({ entries, label, className }: HeaderNavProps) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  // Remember the path a menu was opened on; navigating anywhere closes it.
  const [open, setOpen] = useState<{ id: string; path: string } | null>(null);
  const openId = open?.path === pathname ? open.id : null;
  const close = useCallback(() => setOpen(null), []);
  useOutsidePress(navRef, openId !== null, close);

  return (
    <nav ref={navRef} aria-label={label} className={cn("items-center gap-1", className)}>
      {entries.map((entry) => {
        if (entry.kind === "link") return <DirectLink key={entry.href} href={entry.href} label={entry.label} pathname={pathname} />;
        return (
          <NavDropdown
            key={entry.id}
            group={entry}
            pathname={pathname}
            isOpen={openId === entry.id}
            onOpenChange={(isOpen) => setOpen(isOpen ? { id: entry.id, path: pathname } : null)}
          />
        );
      })}
    </nav>
  );
}

function DirectLink({ href, label, pathname }: { href: string; label: string; pathname: string }) {
  const isActive = isActivePath(pathname, href);
  return (
    <LocalizedLink href={href} aria-current={isActive ? "page" : undefined} className={navItemClass({ isActive })}>
      {label}
      {isActive && <ActiveMark />}
    </LocalizedLink>
  );
}
