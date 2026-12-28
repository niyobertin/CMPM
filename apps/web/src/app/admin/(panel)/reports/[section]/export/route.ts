import { toCsv } from "@cmp/shared/csv";
import { filterQuery, getReportTable } from "@/cms/giving-store";
import { giftFilterKeys } from "../../filters";
import { pickView, reportSections } from "../../sections";

const viewKeys = ["q", "status", ...giftFilterKeys];

/** Every matching row of one view, as cells. The API checks permission, filters and records the download. */
async function everyRow(view: string, filters: Record<string, string | undefined>) {
  return (await getReportTable(filterQuery({ ...filters, view, all: "1", export: "1" }, ["view", "all", "export", ...viewKeys]))).rows;
}

/** The Summary's spreadsheet: the figures behind its charts, in one list. */
async function summarySheet(search: Record<string, string>): Promise<string[][]> {
  const { views } = reportSections.donations;
  const groups = await Promise.all(["months", "channels", "purposes"].map(async (id) => (await everyRow(id, search)).map((row) => [views[id].label, ...views[id].cells(row)])));
  return [["Group", "Name", "Gifts", "Total (USD)", "Latest gift (date & time)"], ...groups.flat()];
}

export async function GET(request: Request, { params }: { params: Promise<{ section: string }> }) {
  const { section: id } = await params;
  const section = Object.hasOwn(reportSections, id) ? reportSections[id] : null;
  if (!section && id !== "summary") return new Response("Not found", { status: 404 });
  const search = Object.fromEntries(new URL(request.url).searchParams);
  let name = "summary";
  let sheet: string[][];
  if (section) {
    const [viewId, view] = pickView(section, search.view);
    name = viewId;
    sheet = [view.columns.map((column) => column.label), ...(await everyRow(viewId, search)).map(view.cells)];
  } else sheet = await summarySheet(search);
  return new Response(toCsv(sheet), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="cmp-report-${name}.csv"`, "Cache-Control": "no-store" },
  });
}
