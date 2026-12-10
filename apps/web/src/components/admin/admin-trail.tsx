"use client";

import { usePathname } from "next/navigation";
import { Breadcrumbs, type Crumb } from "@/components/ui/breadcrumbs";
import { adminNav } from "./nav-items";

const items = adminNav.flatMap((group) => group.items).filter((item) => item.href !== "/admin");

/** The menu item this address belongs to: the longest matching path wins (e.g. Students over a shorter one). */
function sectionFor(pathname: string) {
  return items.filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`)).sort((a, b) => b.href.length - a.href.length)[0];
}

/**
 * "Dashboard › Donations › DON-1234", worked out from the address and the menu, so every
 * dashboard page gets its trail without listing it by hand. `current` is the page's own title.
 */
export function AdminTrail({ current }: { current: string }) {
  const pathname = usePathname();
  if (pathname === "/admin") return null;
  const section = sectionFor(pathname);
  const crumbs: Crumb[] = [{ href: "/admin", label: "Dashboard" }];
  if (section && pathname !== section.href) crumbs.push({ href: section.href, label: section.label });
  crumbs.push({ label: current });
  return <Breadcrumbs items={crumbs} label="Breadcrumb" localized={false} className="mb-2 text-body" />;
}
