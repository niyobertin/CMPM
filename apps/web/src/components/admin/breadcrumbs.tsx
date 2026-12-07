"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminNav } from "./nav-items";

type Crumb = { href: string; label: string };

const navItems = adminNav.flatMap((group) => group.items.map((item) => ({ ...item, group: group.label })));
const extraLabels: Record<string, string> = { "/admin/account": "My account" };

/** "Dashboard › Website content › News & blog › Edit", from the current URL. */
function crumbsFor(pathname: string): Crumb[] {
  const crumbs: Crumb[] = [{ href: "/admin", label: "Dashboard" }];
  const item = navItems.filter((n) => n.href !== "/admin").find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`));
  if (item) {
    crumbs.push({ href: item.href, label: item.label });
    const rest = pathname.slice(item.href.length).split("/").filter(Boolean);
    if (rest[0]) crumbs.push({ href: pathname, label: rest[0] === "new" ? "New" : "Edit" });
  } else if (extraLabels[pathname]) {
    crumbs.push({ href: pathname, label: extraLabels[pathname] });
  }
  return crumbs;
}

export function Breadcrumbs() {
  const crumbs = crumbsFor(usePathname());
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li key={crumb.href + index} className={isLast ? "min-w-0" : "hidden items-center gap-1.5 sm:flex"}>
              {isLast ? (
                <span aria-current="page" className="block truncate font-semibold text-ink-900">{crumb.label}</span>
              ) : (
                <>
                  <Link href={crumb.href} className="text-ink-500 transition-colors hover:text-ink-900">{crumb.label}</Link>
                  <ChevronRight className="size-3.5 text-ink-300" aria-hidden />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
