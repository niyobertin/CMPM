"use client";

import { ChevronRight, Home } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { LocalizedLink } from "@/components/ui/localized-link";

export type BreadcrumbLabels = {
  home: string;
  ariaLabel: string;
  /** Label per URL segment, e.g. `{ news: "News" }`. Unknown segments (slugs, codes) are skipped. */
  segments: Record<string, string>;
  /** Segments that have a label but no page of their own, so they are shown without a link. */
  unlinked: string[];
};

type Crumb = { label: string; href?: string };

type BreadcrumbsProps = {
  labels: BreadcrumbLabels;
  /** Title of the current page; replaces the last URL segment (e.g. a news post's title). */
  current?: string;
  tone?: "light" | "dark";
  className?: string;
};

/** "Home › Section › Page" trail built from the current URL. Renders nothing on the home page. */
export function Breadcrumbs({ labels, current, tone = "dark", className }: BreadcrumbsProps) {
  const crumbs = buildCrumbs(usePathname(), labels, current);
  if (crumbs.length < 2) return null;
  const isLight = tone === "light";
  return (
    <nav aria-label={labels.ariaLabel} className={className}>
      <ol className={cn("flex flex-wrap items-center gap-1.5 text-sm", isLight ? "text-white/75" : "text-ink-500")}>
        {crumbs.map((crumb, index) => (
          <li key={`${crumb.label}-${index}`} className="flex items-center gap-1.5">
            {index > 0 && <ChevronRight className="size-3.5 shrink-0 opacity-70" aria-hidden />}
            <CrumbItem crumb={crumb} isLast={index === crumbs.length - 1} isLight={isLight} isHome={index === 0} />
          </li>
        ))}
      </ol>
    </nav>
  );
}

type CrumbItemProps = { crumb: Crumb; isLast: boolean; isLight: boolean; isHome: boolean };

function CrumbItem({ crumb, isLast, isLight, isHome }: CrumbItemProps) {
  const content = isHome ? (
    <span className="inline-flex items-center gap-1">
      <Home className="size-3.5" aria-hidden />
      {crumb.label}
    </span>
  ) : (
    crumb.label
  );
  if (isLast || !crumb.href) {
    return (
      <span aria-current={isLast ? "page" : undefined} className={cn("line-clamp-1 font-medium", isLight ? "text-white" : "text-ink-900")}>
        {content}
      </span>
    );
  }
  return (
    <LocalizedLink href={crumb.href} className={cn("transition-colors", isLight ? "hover:text-white" : "hover:text-brand-700")}>
      {content}
    </LocalizedLink>
  );
}

/** Turns `/en/news/my-post` into Home › News › {current}. */
function buildCrumbs(pathname: string, labels: BreadcrumbLabels, current?: string): Crumb[] {
  const segments = pathname.split("/").filter(Boolean).slice(1);
  const crumbs: Crumb[] = [{ label: labels.home, href: "/" }];
  segments.forEach((segment, index) => {
    const isLast = index === segments.length - 1;
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    if (isLast && current) crumbs.push({ label: current });
    else if (labels.segments[segment]) crumbs.push({ label: labels.segments[segment], href: labels.unlinked.includes(segment) ? undefined : href });
  });
  return crumbs;
}
