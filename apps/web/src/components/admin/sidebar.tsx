"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/cn";
import { rail } from "@/components/ui/rail";
import { navIcons } from "./nav-icons";
import { isNavParent, type NavGroup, type NavLeaf, type NavParent } from "./nav-items";
import { useSidebar } from "./sidebar-context";

const OPEN_KEY = "cmp-nav-open";
const OPEN_EVENT = "cmp-nav-open";

function isActive(pathname: string, href: string): boolean {
  // Dashboard and the report summary have pages under them that are menu items of their own.
  return href === "/admin" || href === "/admin/reports" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function parentHasActive(pathname: string, parent: NavParent): boolean {
  return parent.children.some((child) => isActive(pathname, child.href));
}

function subscribeOpen(callback: () => void) {
  window.addEventListener(OPEN_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(OPEN_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readOpen(): string {
  try {
    return localStorage.getItem(OPEN_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function parseOpen(raw: string): Record<string, boolean> {
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" ? (value as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function useOpenMap(): Record<string, boolean> {
  const raw = useSyncExternalStore(subscribeOpen, readOpen, () => "{}");
  return parseOpen(raw);
}

function persistOpen(label: string, open: boolean) {
  try {
    const stored = parseOpen(localStorage.getItem(OPEN_KEY) ?? "{}");
    stored[label] = open;
    localStorage.setItem(OPEN_KEY, JSON.stringify(stored));
    window.dispatchEvent(new Event(OPEN_EVENT));
  } catch {
    // Storage can be unavailable (private mode); the menu still works.
  }
}

/** Dark compact menu: wide with labels, or a 64px rail of icons (tooltip shows each name). */
export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const { drawerOpen, closeDrawer, closeOnLink } = useSidebar();

  return (
    <>
      {drawerOpen && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={closeDrawer} aria-hidden />}
      <aside className={cn(rail.aside, "bg-ink-900 text-ink-100")} onClick={closeOnLink}>
        <BrandCard />
        <nav aria-label="Admin" className={cn("flex-1 overflow-x-hidden overflow-y-auto pb-5", rail.nav)}>
          {groups.map((group, index) => (
            <NavSection key={group.label || "main"} group={group} pathname={pathname} first={index === 0} />
          ))}
        </nav>
      </aside>
    </>
  );
}

function BrandCard() {
  return (
    <Link href="/admin" aria-label={siteConfig.shortName} className="mx-auto mb-2 flex h-14 items-center px-3 lg:group-data-[rail=expanded]/frame:mx-0 max-lg:group-data-[drawer=open]/frame:mx-0">
      <span className={cn("block shrink-0", rail.logo)}>
        <Image src={siteConfig.logoLight} alt="" {...siteConfig.logoSize} className="h-8 w-auto max-w-none" priority />
      </span>
    </Link>
  );
}

function NavSection({ group, pathname, first }: { group: NavGroup; pathname: string; first: boolean }) {
  return (
    <div className={cn(!first && "mt-4")}>
      {group.label && (
        <>
          <p className={cn("mb-1.5 px-3 text-[10px] font-bold tracking-[0.08em] text-ink-300 uppercase", rail.block)}>{group.label}</p>
          <hr className={cn("mx-3 mb-2 border-white/10", rail.railOnly)} />
        </>
      )}
      <ul className="space-y-0.5">
        {group.items.map((item) => (isNavParent(item) ? (
          <NavSubmenu key={item.label} item={item} pathname={pathname} />
        ) : (
          <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} />
        )))}
      </ul>
    </div>
  );
}

/** Gap between the rail and the flyout (px), and how long it stays after the pointer leaves. */
const FLYOUT_GAP = 6;
const CLOSE_DELAY_MS = 120;

function NavSubmenu({ item, pathname }: { item: NavParent; pathname: string }) {
  const { collapsed, drawerOpen } = useSidebar();
  const stored = useOpenMap();
  const active = parentHasActive(pathname, item);
  // The parent of the current route always opens; other parents remember the manual choice.
  const expanded = active || Boolean(stored[item.label]);
  const [flyout, setFlyout] = useState<{ top: number; left: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const button = useRef<HTMLButtonElement>(null);

  /** The sidebar shows icons only (folded on desktop, or the phone rail): children go in a flyout. */
  const narrow = () => collapsed || (!window.matchMedia("(min-width: 1024px)").matches && !drawerOpen);

  const open = () => {
    clearTimeout(timer.current);
    const box = button.current?.getBoundingClientRect();
    if (box) setFlyout({ top: box.top, left: box.right + FLYOUT_GAP });
  };
  const closeSoon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlyout(null), CLOSE_DELAY_MS);
  };
  // Hover opens the flyout, except when the wide sidebar already lists the children inline.
  const hover = () => (narrow() || !expanded) && open();

  useEffect(() => {
    if (!flyout) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setFlyout(null);
    const onDown = (event: PointerEvent) => !button.current?.closest("li")?.contains(event.target as Node) && setFlyout(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [flyout]);

  const toggle = () => {
    if (narrow()) return flyout ? setFlyout(null) : open();
    setFlyout(null);
    persistOpen(item.label, !expanded);
  };

  const Icon = navIcons[item.icon];
  return (
    <li onMouseEnter={hover} onMouseLeave={closeSoon} onFocus={hover} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && closeSoon()}>
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-expanded={flyout ? true : expanded}
        aria-haspopup="menu"
        aria-label={item.label}
        className={cn(
          "flex h-[34px] w-full items-center gap-[10px] rounded-md px-3 text-[13px] font-medium transition-colors",
          rail.item,
          active ? "bg-white/10 text-white" : "text-ink-100 hover:bg-white/5 hover:text-white",
          flyout && "bg-white/5 text-white",
        )}
      >
        <Icon className={cn("size-4 shrink-0", active ? "text-accent-400" : "text-ink-200")} aria-hidden />
        <span className={cn("flex-1 text-left", rail.label)}>{item.label}</span>
        <ChevronDown className={cn("hidden size-3.5 shrink-0 text-ink-300 transition-transform lg:group-data-[rail=expanded]/frame:block max-lg:group-data-[drawer=open]/frame:block", expanded && "rotate-180")} aria-hidden />
      </button>
      {expanded && (
        <ul className={cn("mt-0.5 mb-1 space-y-0.5 pl-5", rail.block)}>
          {item.children.map((child) => (
            <NavLink key={child.href} item={child} active={isActive(pathname, child.href)} submenu />
          ))}
        </ul>
      )}
      {flyout && <Flyout item={item} pathname={pathname} position={flyout} onNavigate={() => setFlyout(null)} />}
    </li>
  );
}

/** Floating list of a parent's subsections beside the rail. Fixed position, so the scrolling sidebar cannot clip it. */
function Flyout({ item, pathname, position, onNavigate }: { item: NavParent; pathname: string; position: { top: number; left: number }; onNavigate: () => void }) {
  return (
    <div role="menu" aria-label={item.label} style={{ top: position.top, left: position.left }} className="fixed z-50 min-w-48 max-w-[calc(100vw-5rem)] rounded-lg border border-white/10 bg-ink-900 p-1.5 shadow-card-hover">
      <p className="px-2.5 pt-1 pb-1.5 text-[10px] font-bold tracking-[0.08em] text-ink-300 uppercase">{item.label}</p>
      <ul className="space-y-0.5">
        {item.children.map((child) => {
          const active = isActive(pathname, child.href);
          const Icon = navIcons[child.icon];
          return (
            <li key={child.href}>
              <Link
                href={child.href}
                role="menuitem"
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn("flex h-9 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors", active ? "bg-white/10 font-semibold text-white" : "text-ink-100 hover:bg-white/5 hover:text-white")}
              >
                <Icon className={cn("size-4 shrink-0", active ? "text-accent-400" : "text-ink-200")} aria-hidden />
                {child.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function NavLink({ item, active, submenu = false }: { item: NavLeaf; active: boolean; submenu?: boolean }) {
  const Icon = navIcons[item.icon];
  return (
    <li>
      <Link
        href={item.href}
        aria-label={item.label}
        title={item.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-[34px] items-center gap-[10px] rounded-md px-3 font-medium transition-colors",
          submenu ? "h-[30px] text-[12px]" : "text-[13px]",
          rail.item,
          active ? "bg-white/10 font-semibold text-white" : "text-ink-100 hover:bg-white/5 hover:text-white",
        )}
      >
        <Icon className={cn(submenu ? "size-3.5" : "size-4", "shrink-0", active ? "text-accent-400" : submenu ? "text-ink-300" : "text-ink-200")} aria-hidden />
        <span className={cn(rail.label, submenu && "text-[12px]")}>{item.label}</span>
      </Link>
    </li>
  );
}
