"use client";

import { useRef, useState } from "react";
import { defaultPageSize, pageAfterResize, pageSizes, paginate } from "@/lib/pagination";
import type { PaginationBarProps } from "./pagination-bar";

type PagerProps = Pick<PaginationBarProps, "page" | "pageSize" | "total" | "onPage" | "onPageSize" | "sizes">;

/**
 * Pages a list that is already in the browser (filtered cards, a sponsor's payments).
 * Going back to page 1 when the filters change the list is left to the caller's `resetKey`.
 */
export function usePagedItems<T>(items: T[], options: { sizes?: readonly number[]; resetKey?: string } = {}) {
  const sizes = options.sizes ?? pageSizes;
  const [state, setState] = useState({ page: 1, pageSize: options.sizes ? sizes[0] : defaultPageSize, key: options.resetKey });
  const top = useRef<HTMLDivElement>(null);
  const current = state.key === options.resetKey ? state : { ...state, page: 1, key: options.resetKey };
  if (current !== state) setState(current);
  const { items: visible, page } = paginate(items, current);

  const scrollToTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    top.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };
  const pager: PagerProps = {
    page,
    pageSize: current.pageSize,
    total: items.length,
    sizes,
    onPage: (next) => {
      setState({ ...current, page: next });
      scrollToTop();
    },
    onPageSize: (size) => setState({ ...current, pageSize: size, page: pageAfterResize({ page, pageSize: current.pageSize }, size) }),
  };
  return { visible, pager, top };
}
