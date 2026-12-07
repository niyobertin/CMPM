"use client";

import {
  CalendarDays, ClipboardList, Handshake, Image as ImageIcon, Images, LayoutDashboard, Mail, Menu, MessageSquareQuote,
  Newspaper, Settings, Sprout, UserCog, Users, UsersRound, X, type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import type { NavGroup, NavIcon } from "./nav-items";

const icons: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard, news: Newspaper, events: CalendarDays, programmes: Sprout,
  testimonials: MessageSquareQuote, team: UsersRound, gallery: Images, partners: Handshake,
  media: ImageIcon, messages: Mail, subscribers: Users, settings: Settings, users: UserCog,
  audit: ClipboardList, account: UserCog,
};

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop: fixed column. Mobile: a menu button that opens the same links as a drawer. */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const pathname = usePathname();
  const isOpen = openedOn === pathname;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpenedOn(isOpen ? null : pathname)}
        className="fixed top-3 left-3 z-40 rounded-lg bg-white p-2 shadow-card lg:hidden"
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
      >
        {isOpen ? <X className="size-5" /> : <Menu className="size-5" />}
      </button>
      {isOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpenedOn(null)} aria-hidden />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-ink-900 text-ink-100 transition-transform duration-200 lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Link href="/admin" className="flex items-center gap-3 px-5 pt-14 pb-5 lg:pt-5">
          <Image src={siteConfig.logo} alt="" width={852} height={544} className="h-10 w-auto" />
          <span className="text-sm leading-tight font-bold text-white">
            {siteConfig.shortName}
            <span className="block text-xs font-medium text-ink-300">Admin dashboard</span>
          </span>
        </Link>
        <nav aria-label="Admin" className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
          {groups.map((group) => (
            <NavSection key={group.label || "main"} group={group} pathname={pathname} />
          ))}
        </nav>
      </aside>
    </>
  );
}

function NavSection({ group, pathname }: { group: NavGroup; pathname: string }) {
  return (
    <div>
      {group.label && <p className="mb-1 px-3 text-xs font-semibold tracking-wide text-ink-400 uppercase">{group.label}</p>}
      <ul className="space-y-0.5">
        {group.items.map((item) => {
          const Icon = icons[item.icon];
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-white/10 text-white" : "text-ink-200 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className={cn("size-4 shrink-0", active && "text-accent-400")} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
