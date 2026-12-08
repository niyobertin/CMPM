"use client";

import {
  BarChart3, CalendarDays, ClipboardList, GraduationCap, MessageSquareText, Type, Scale, HandCoins, Package, FolderOpen, Handshake, Images, LayoutGrid, Mail, MessageSquareQuote,
  Network, Newspaper, Settings, Target, UserCog, Users, UsersRound, type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import type { NavGroup, NavIcon } from "./nav-items";
import { useSidebar } from "./sidebar-context";

const icons: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutGrid, news: Newspaper, events: CalendarDays, programmes: Network, campaigns: Target,
  testimonials: MessageSquareQuote, team: UsersRound, gallery: Images, partners: Handshake,
  media: FolderOpen, texts: Type, donations: HandCoins, students: GraduationCap, gifts: Package, reports: BarChart3, reconciliation: Scale, messages: Mail, sms: MessageSquareText, subscribers: Users, settings: Settings, users: UserCog,
  audit: ClipboardList, account: UserCog,
};

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const { mobileOpen, collapsed, closeMobile } = useSidebar();

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={closeMobile} aria-hidden />}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-ink-900 text-ink-100 transition-transform duration-200",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          !collapsed && "lg:translate-x-0",
        )}
      >
        <BrandCard />
        <nav aria-label="Admin" className="flex-1 space-y-6 overflow-y-auto px-4 pb-6">
          {groups.map((group) => (
            <NavSection key={group.label || "main"} group={group} pathname={pathname} />
          ))}
        </nav>
      </aside>
    </>
  );
}

function BrandCard() {
  return (
    <Link href="/admin" className="m-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-card">
      <Image src={siteConfig.logo} alt="" width={852} height={544} className="h-11 w-auto" priority />
      <span className="text-base leading-tight font-bold text-ink-900">{siteConfig.shortName}</span>
    </Link>
  );
}

function NavSection({ group, pathname }: { group: NavGroup; pathname: string }) {
  return (
    <div>
      {group.label && <p className="mb-2 px-3 text-xs font-bold tracking-wider text-ink-300 uppercase">{group.label}</p>}
      <ul className="space-y-1">
        {group.items.map((item) => {
          const Icon = icons[item.icon];
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium sm:text-base transition-colors",
                  active ? "bg-white/10 font-semibold text-white" : "text-ink-100 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className={cn("size-5 shrink-0", active ? "text-accent-400" : "text-ink-200")} aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
