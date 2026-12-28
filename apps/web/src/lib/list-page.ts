import { dateRange, type ListView } from "./list-view";
import type { Paged } from "./list-pages";
import { readPage } from "./pagination";

/** A page of a dashboard list, with how many records of each status the period holds. */
export type ListPage<T> = Paged<T> & { statusCounts: Record<string, number> };

/** The query that asks the API for this page: period, order, status and page from the address. */
export function listQuery(params: Record<string, string | undefined>, view: ListView, extra: Record<string, string | undefined> = {}): string {
  const { page, pageSize } = readPage(params);
  const values = { page: String(page), pageSize: String(pageSize), sort: view.sort, status: params.status, ...dateRange(view), ...extra };
  return `?${new URLSearchParams(Object.entries(values).filter((entry): entry is [string, string] => Boolean(entry[1])))}`;
}

export const inPeriod = (list: ListPage<unknown>) => Object.values(list.statusCounts).reduce((sum, count) => sum + count, 0);
