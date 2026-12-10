/** Row number for dashboard lists: counts from 1 in the order shown. */
export function RowNumber({ n, as: Tag = "td" }: { n: number; as?: "td" | "span" }) {
  return <Tag className="w-10 px-4 py-3 text-caption font-semibold text-ink-400 tabular-nums">{n}</Tag>;
}

/** The matching header cell. */
export function NumberHeader() {
  return <th className="w-10 px-4 py-3" scope="col"><span aria-hidden>#</span><span className="sr-only">Number</span></th>;
}
