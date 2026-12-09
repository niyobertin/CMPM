"use client";

import { Children } from "react";
import { cn } from "@/lib/cn";
import { gridPageSizes } from "@/lib/pagination";
import { CardGrid } from "./card-grid";
import { PaginationBar, type PaginationLabels } from "./pagination-bar";
import { usePagedItems } from "./use-paged-items";

type PagedListProps = {
  /** Already-rendered rows or cards, each with its own key. */
  children: React.ReactNode;
  labels?: PaginationLabels;
  /** Lay the items out as a card grid with this many columns on wide screens, or… */
  grid?: 2 | 3 | 4;
  /** …as a list with these classes (e.g. "divide-y"). */
  listClassName?: string;
  tone?: "admin" | "site";
};

/** Splits server-rendered cards or rows into pages, with the per-page choice under them. */
export function PagedList({ children, labels, grid, listClassName, tone }: PagedListProps) {
  const items = Children.toArray(children);
  const { visible, pager, top } = usePagedItems(items, { sizes: grid ? gridPageSizes : undefined });
  return (
    <div ref={top} className="scroll-mt-28">
      {grid ? <CardGrid key={pager.page} cols={grid}>{visible}</CardGrid> : <ul className={cn(listClassName)}>{visible}</ul>}
      <PaginationBar {...pager} labels={labels} tone={tone} />
    </div>
  );
}
