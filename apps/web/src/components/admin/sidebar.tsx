"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { rail } from "@/components/ui/rail";
import { navIcons } from "./nav-icons";
import type { NavGroup, NavItem } from "./nav-items";
import { useSidebar } from "./sidebar-context";

function isActive(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

/** Dark menu: wide with labels, or a rail of icons (hover or long-press shows each name). */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const { drawerOpen, closeDrawer, closeOnLink } = useSidebar();

  return (
    <>
      {drawerOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={closeDrawer} aria-hidden />}
      <aside className={cn(rail.aside, "bg-ink-900 text-ink-100")} onClick={closeOnLink}>
        <BrandCard />
        <nav aria-label="Admin" className={cn("flex-1 space-y-4 overflow-x-hidden overflow-y-auto pb-6", rail.nav)}>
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
    <Link href="/admin" aria-label={siteConfig.shortName} className="mx-auto my-4 flex h-14 items-center px-2 lg:group-data-[rail=expanded]/frame:mx-4 max-lg:group-data-[drawer=open]/frame:mx-4">
      <span className={cn("block shrink-0", rail.logo)}>
        <Image src={siteConfig.logoLight} alt="" {...siteConfig.logoSize} className="h-9 w-auto max-w-none" priority />
      </span>
    </Link>
  );
}

function NavSection({ group, pathname }: { group: NavGroup; pathname: string }) {
  return (
    <div>
      {group.label && (
        <>
          <p className={cn("mb-2 px-3 text-caption font-bold tracking-wider text-ink-300 uppercase", rail.block)}>{group.label}</p>
          <hr className={cn("mx-3 mb-3 border-white/10", rail.railOnly)} />
        </>
      )}
      <ul className="space-y-1">
        {group.items.map((item) => <NavLink key={item.href} item={item} isActive={isActive(pathname, item.href)} />)}
      </ul>
    </div>
  );
}

function NavLink({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const Icon = navIcons[item.icon];
  return (
    <li>
      <Link
        href={item.href}
        aria-label={item.label}
        title={item.label}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-body font-medium transition-colors",
          rail.item,
          isActive ? "bg-white/10 font-semibold text-white" : "text-ink-100 hover:bg-white/5 hover:text-white",
        )}
      >
        <Icon className={cn("size-5 shrink-0", isActive ? "text-accent-400" : "text-ink-200")} aria-hidden />
        <span className={rail.label}>{item.label}</span>
      </Link>
    </li>
  );
}
