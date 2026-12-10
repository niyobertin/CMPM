/**
 * Page and page-size rules shared by every list. Choices live in the address
 * (?page=2&pageSize=50) on dashboard lists, so a refresh or a shared link keeps them.
 */

export const pageSizes = [10, 20, 50, 100] as const;
export const defaultPageSize = 20;
/** Card grids page by twelves so rows of 2, 3 or 4 cards always come out full. */
export const gridPageSizes = [12, 24, 48, 96] as const;

export type PageState = { page: number; pageSize: number };
/** A page number, or "gap" where the numbers in between are left out ("1 … 4 5 6 … 12"). */
export type PageSlot = number | "gap";

const positiveInt = (value?: string) => (value && /^\d+$/.test(value) && Number(value) > 0 ? Number(value) : undefined);

/** Reads ?page and ?pageSize; a size that is not offered falls back to the default. */
export function readPage(params: Record<string, string | undefined>, fallbackSize = defaultPageSize): PageState {
  const size = positiveInt(params.pageSize);
  const pageSize = pageSizes.find((s) => s === size) ?? fallbackSize;
  return { page: positiveInt(params.page) ?? 1, pageSize };
}

export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

/** The items on one page. A page past the end shows the last page instead of nothing. */
export function paginate<T>(items: T[], { page, pageSize }: PageState): { items: T[]; page: number } {
  const current = Math.min(page, pageCount(items.length, pageSize));
  return { items: items.slice((current - 1) * pageSize, current * pageSize), page: current };
}

/** The page that still shows the first item of the current page after the size changes. */
export function pageAfterResize({ page, pageSize }: PageState, nextSize: number): number {
  return Math.floor(((page - 1) * pageSize) / nextSize) + 1;
}

/** Page buttons to show: always the first and last, the current one and its neighbours. */
export function pageSlots(page: number, pages: number): PageSlot[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const middle = [page - 1, page, page + 1].filter((p) => p > 1 && p < pages);
  const slots: PageSlot[] = [1];
  if (middle[0] > 2) slots.push("gap");
  slots.push(...middle);
  if (middle[middle.length - 1] < pages - 1) slots.push("gap");
  slots.push(pages);
  return slots;
}

/** One page of a list from the address parameters, with the row number the page starts after. */
export function pageFromParams<T>(items: T[], params: Record<string, string | undefined>, fallbackSize?: number) {
  const { page: asked, pageSize } = readPage(params, fallbackSize);
  const { items: shown, page } = paginate(items, { page: asked, pageSize });
  return { shown, page, pageSize, offset: (page - 1) * pageSize };
}
