import { pageKeys, type Paged } from "@/lib/list-pages";
import type { PaginationLabels } from "./pagination-bar";
import { UrlPagination } from "./url-pagination";

type ListPagerProps = { params: Record<string, string | undefined>; name: string; list: Paged<unknown>; labels?: PaginationLabels };

/** Page buttons for one list the API paged; several lists on a screen each keep their own page. */
export function ListPager({ params, name, list, labels }: ListPagerProps) {
  const keys = pageKeys(name);
  return <UrlPagination params={params} page={list.page} pageSize={list.pageSize} total={list.total} pageKey={keys.page} sizeKey={keys.size} labels={labels} />;
}
