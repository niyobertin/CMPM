"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { cn } from "@/lib/cn";
import { defaultPageSize, pageAfterResize } from "@/lib/pagination";
import { PaginationBar, type PaginationLabels } from "./pagination-bar";

type UrlPaginationProps = {
  /** The page's current address parameters; filters and sorting are kept in every link. */
  params: Record<string, string | undefined>;
  page: number;
  pageSize: number;
  total: number;
  labels?: PaginationLabels;
  /** Address parameters to use, where a screen pages more than one list. */
  pageKey?: string;
  sizeKey?: string;
};

/** Writes the address: the page only when past 1, the size only when it is not the default. */
function hrefWith(pathname: string, params: UrlPaginationProps["params"], page: number, pageSize: number, pageKey = "page", sizeKey = "pageSize"): string {
  const query = new URLSearchParams();
  const values = { ...params, [pageKey]: page > 1 ? String(page) : undefined, [sizeKey]: pageSize !== defaultPageSize ? String(pageSize) : undefined };
  for (const [key, value] of Object.entries(values)) if (value) query.set(key, value);
  return query.size ? `${pathname}?${query}` : pathname;
}

/** Pagination for lists the server pages: ?page= and ?pageSize= in the address. */
export function UrlPagination({ params, page, pageSize, total, labels, pageKey, sizeKey }: UrlPaginationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const handlePageSize = (size: number) => {
    const next = hrefWith(pathname, params, pageAfterResize({ page, pageSize }, size), size, pageKey, sizeKey);
    startTransition(() => router.replace(next, { scroll: false }));
  };
  return (
    <PaginationBar
      page={page}
      pageSize={pageSize}
      total={total}
      labels={labels}
      hrefFor={(target) => hrefWith(pathname, params, target, pageSize, pageKey, sizeKey)}
      onPageSize={handlePageSize}
      className={cn("transition-opacity", pending && "opacity-60")}
    />
  );
}
