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
};

/** Writes the address: the page only when past 1, the size only when it is not the default. */
function hrefWith(pathname: string, params: UrlPaginationProps["params"], page: number, pageSize: number): string {
  const query = new URLSearchParams();
  const values = { ...params, page: page > 1 ? String(page) : undefined, pageSize: pageSize !== defaultPageSize ? String(pageSize) : undefined };
  for (const [key, value] of Object.entries(values)) if (value) query.set(key, value);
  return query.size ? `${pathname}?${query}` : pathname;
}

/** Pagination for lists the server pages: ?page= and ?pageSize= in the address. */
export function UrlPagination({ params, page, pageSize, total, labels }: UrlPaginationProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const handlePageSize = (size: number) => {
    const next = hrefWith(pathname, params, pageAfterResize({ page, pageSize }, size), size);
    startTransition(() => router.replace(next, { scroll: false }));
  };
  return (
    <PaginationBar
      page={page}
      pageSize={pageSize}
      total={total}
      labels={labels}
      hrefFor={(target) => hrefWith(pathname, params, target, pageSize)}
      onPageSize={handlePageSize}
      className={cn("transition-opacity", pending && "opacity-60")}
    />
  );
}
