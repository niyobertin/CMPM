"use client";

import { ChevronDown, ExternalLink, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";
import { initials } from "./portal-format";
import { SignOutButton } from "./sign-out-button";

type PortalUserMenuProps = { name: string; email: string; t: Dictionary["portal"]; locale: string };

/** Avatar with a dropdown (profile, website, sign out), like the staff dashboard's account menu. */
export function PortalUserMenu({ name, email, t, locale }: PortalUserMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div ref={root} className="relative">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-3 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-ink-50">
        <span className="grid size-10 place-items-center rounded-full bg-brand-700 text-body font-bold text-white">{initials(name)}</span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block max-w-40 truncate text-body font-bold text-ink-900">{name}</span>
          <span className="block text-caption text-ink-500">{t.sponsorRole}</span>
        </span>
        <ChevronDown className={cn("size-4 text-ink-400 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card-hover">
          <div className="border-b border-ink-100 px-4 py-3">
            <p className="truncate text-body font-semibold">{name}</p>
            <p className="truncate text-caption text-ink-500">{email}</p>
          </div>
          <div className="p-1.5">
            <MenuLink href="/sponsor/my?tab=profile" onSelect={() => setOpen(false)}><UserRound className="size-4" aria-hidden /> {t.nav.profile}</MenuLink>
            <MenuLink href="/" onSelect={() => setOpen(false)}><ExternalLink className="size-4" aria-hidden /> {t.backToSite}</MenuLink>
          </div>
          <div className="border-t border-ink-100 p-1.5">
            <SignOutButton t={t} locale={locale} className="w-full rounded-lg px-3 py-2 text-body text-danger hover:bg-danger/5" />
          </div>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, onSelect, children }: { href: string; onSelect: () => void; children: React.ReactNode }) {
  return (
    <LocalizedLink href={href} role="menuitem" onClick={onSelect} className="flex items-center gap-3 rounded-lg px-3 py-2 text-body font-medium text-ink-700 hover:bg-ink-50">
      {children}
    </LocalizedLink>
  );
}
