import ExcelJS from "exceljs";
import { importColumns, needCategories, type Need, type StudentInput } from "@cmp/shared/sponsorship";

export type ImportRowError = { row: number; message: string };

const needColumns = needCategories.map((category, index) => ({ category, column: 7 + index })); // columns G..L

function text(cell: ExcelJS.Cell): string {
  const value = cell.value;
  if (value === null || value === undefined) return "";
  if (typeof value === "object" && "text" in value) return String(value.text).trim();
  if (typeof value === "object" && "result" in value) return String(value.result ?? "").trim();
  return String(value).trim();
}

function amount(cell: ExcelJS.Cell): number {
  const parsed = Number(text(cell).replace(/[^\d.]/g, ""));
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}

function rowToStudent(row: ExcelJS.Row): StudentInput {
  const needs: Need[] = needColumns.map(({ category, column }) => ({ category, label: "", amount: amount(row.getCell(column)) }));
  const birthYear = Number(text(row.getCell(5)));
  return {
    fullName: text(row.getCell(1)),
    school: text(row.getCell(2)),
    className: text(row.getCell(3)),
    location: text(row.getCell(4)),
    birthYear: birthYear >= 1990 && birthYear <= 2030 ? birthYear : null,
    background: text(row.getCell(6)),
    needs,
    consent: /^(y|yes|yego|oui|ndiyo|1|true)$/i.test(text(row.getCell(13))),
    published: false,
  };
}

/** Reads the first sheet of an .xlsx file. Row 1 is the header; empty rows are skipped. */
export async function readStudentWorkbook(buffer: Buffer): Promise<{ students: { row: number; input: StudentInput }[]; errors: ImportRowError[] }> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = workbook.worksheets[0];
  const students: { row: number; input: StudentInput }[] = [];
  const errors: ImportRowError[] = [];
  sheet?.eachRow((row, number) => {
    if (number === 1) return;
    const input = rowToStudent(row);
    if (!input.fullName && input.needs.every((n) => n.amount === 0)) return;
    if (input.fullName.length < 2) errors.push({ row: number, message: "Missing the child's full name." });
    else students.push({ row: number, input });
  });
  return { students, errors };
}

/** The template staff download, fill in and upload. */
export async function templateWorkbook(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Students");
  sheet.addRow([...importColumns]);
  sheet.addRow(["Example Child", "GS Example", "P4", "Rwamagana", 2015, "Lives with grandmother; father passed away.", 60000, 25000, 15000, 30000, 0, 0, "yes"]);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((column) => (column.width = 22));
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
