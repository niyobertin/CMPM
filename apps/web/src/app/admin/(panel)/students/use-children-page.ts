"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { defaultPageSize, pageAfterResize } from "@/lib/pagination";
import type { StudentRow } from "@/lib/api-types";
import type { Paged } from "@/lib/list-pages";
import { childrenPage } from "./children-actions";
import type { View } from "./children-view";

/** The page of children for the current filters, fetched again when they, the page or the records change. */
export function useChildrenPage(view: View, records: unknown) {
  const key = JSON.stringify(view);
  const [state, setState] = useState({ page: 1, pageSize: defaultPageSize as number, key });
  const [list, setList] = useState<Paged<StudentRow> | null>(null);
  const [pending, startTransition] = useTransition();
  const latest = useRef(0);
  // A changed filter starts again from the first page.
  const current = state.key === key ? state : { ...state, page: 1, key };
  if (current !== state) setState(current);

  useEffect(() => {
    const request = ++latest.current;
    const timer = setTimeout(() => startTransition(async () => {
      const answer = await childrenPage(JSON.parse(current.key) as View, current.page, current.pageSize);
      if (request === latest.current) setList(answer);
    }), 200);
    return () => clearTimeout(timer);
  }, [current.key, current.page, current.pageSize, records]);

  const pager = {
    page: list?.page ?? 1,
    pageSize: current.pageSize,
    total: list?.total ?? 0,
    onPage: (page: number) => setState({ ...current, page }),
    onPageSize: (pageSize: number) => setState({ ...current, pageSize, page: pageAfterResize({ page: current.page, pageSize: current.pageSize }, pageSize) }),
  };
  return { list, pager, loading: pending || !list };
}
