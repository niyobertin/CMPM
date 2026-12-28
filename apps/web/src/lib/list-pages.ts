import { readPage } from "./pagination";

/** One page of a list, as the API sends it under `pages.<name>`. */
export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

type Params = Record<string, string | undefined>;

/** The address parameters a list's page and size live in: ?page/?pageSize, or ?payments/?paymentsSize. */
export const pageKeys = (name: string) => (name === "all" ? { page: "page", size: "pageSize" } : { page: name, size: `${name}Size` });

/** The query that asks the API for the page of each list named in the address. */
export function pagesQuery(params: Params, names: string[]): string {
  const parts = names.map((name) => {
    const keys = pageKeys(name);
    const { page, pageSize } = readPage({ page: params[keys.page], pageSize: params[keys.size] });
    return `${name}:${page}:${pageSize}`;
  });
  return `?pages=${parts.join(",")}`;
}

/** Row numbers continue across pages. */
export const offsetOf = ({ page, pageSize }: Paged<unknown>) => (page - 1) * pageSize;
