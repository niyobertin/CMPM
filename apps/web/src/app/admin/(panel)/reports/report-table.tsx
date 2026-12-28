import { NumberHeader, RowNumber } from "@/components/admin/row-number";
import type { ReportTableRow } from "@/lib/api-types";
import { cn } from "@/lib/cn";
import type { ReportView } from "./sections";

/** One page of rows; `offset` keeps the numbering running across pages. */
export function ReportTable({ view, rows, offset }: { view: ReportView; rows: ReportTableRow[]; offset: number }) {
  const align = (index: number) => (view.columns[index].numeric ? "text-right tabular-nums" : "text-left");
  return (
    <div className="overflow-x-auto rounded-xl border border-ink-100 bg-white shadow-xs">
      <table className="w-full whitespace-nowrap text-body">
        <thead className="bg-ink-50 text-caption text-ink-500 uppercase">
          <tr><NumberHeader />{view.columns.map((column, i) => <th key={column.label} className={cn("px-4 py-3", align(i))}>{column.label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {rows.map((row, n) => (
            <tr key={row.key ?? n}>
              <RowNumber n={offset + n + 1} />
              {view.cells(row).map((value, i) => <td key={i} className={cn("px-4 py-2.5", align(i))}>{value}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
