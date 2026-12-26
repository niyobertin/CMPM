"use client";

import { ChevronDown, ExternalLink, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/admin/login/actions";
import { cn } from "@/lib/cn";
import { ConfirmButton } from "./confirm-button";

type UserMenuProps = { name: string; email: string; roleLabel: string };

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Avatar button with a dropdown: account, website, sign out. Closes on outside click and Escape. */
export function UserMenu({ name, email, roleLabel }: UserMenuProps) {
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
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-3 rounded-full py-1 pr-2 pl-1 transition-colors hover:bg-ink-50 focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:outline-none"
      >
        <span className="grid size-11 place-items-center rounded-full bg-brand-700 text-body font-bold text-white">{initials(name)}</span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block text-body font-bold text-ink-900">{name}</span>
          <span className="block text-caption text-ink-500">{roleLabel}</span>
        </span>
        <ChevronDown className={cn("size-4 text-ink-400 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card-hover">
          <div className="border-b border-ink-100 px-4 py-3">
            <p className="truncate text-body font-semibold">{name}</p>
            <p className="truncate text-caption text-ink-500">{email}</p>
          </div>
          <div className="p-1.5">
            <MenuLink href="/admin/account" icon={UserRound} onSelect={() => setOpen(false)}>My account</MenuLink>
            <MenuLink href="/en" icon={ExternalLink} external onSelect={() => setOpen(false)}>View website</MenuLink>
          </div>
          <div className="border-t border-ink-100 p-1.5">
            <ConfirmButton title="Sign out?" message="You will need your password and a new emailed code to sign in again." confirmLabel="Sign out" pendingLabel="Signing out…" successMessage="Signed out." formAction={signOut} className="w-full justify-start gap-3 px-3 text-danger hover:bg-danger/5">
              <LogOut className="size-4" aria-hidden /> Sign out
            </ConfirmButton>
          </div>
        </div>
      )}
    </div>
  );
}

type MenuLinkProps = { href: string; icon: typeof LogOut; external?: boolean; onSelect: () => void; children: React.ReactNode };

function MenuLink({ href, icon: Icon, external, onSelect, children }: MenuLinkProps) {
  const className = "flex items-center gap-3 rounded-lg px-3 py-2 text-body font-medium text-ink-700 hover:bg-ink-50 hover:text-ink-900";
  if (external) {
    return (
      <a href={href} target="_blank" role="menuitem" onClick={onSelect} className={className}>
        <Icon className="size-4" aria-hidden /> {children}
      </a>
    );
  }
  return (
    <Link href={href} role="menuitem" onClick={onSelect} className={className}>
      <Icon className="size-4" aria-hidden /> {children}
    </Link>
  );
}
