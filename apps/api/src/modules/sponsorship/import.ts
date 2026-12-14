import ExcelJS from "exceljs";
import { importColumns, type StudentInput } from "@cmp/shared/sponsorship";

export type ImportRowMessage = { row: number; message: string };

type Field =
  | "fullName" | "dateOfBirth" | "birthYear" | "gender" | "fatherName" | "motherName" | "siblings" | "familyInfo"
  | "className" | "school" | "location" | "background" | "favoriteSubject" | "favoriteColour" | "favoriteFood"
  | "favoriteGame" | "dream" | "monthlyAmountUsd" | "consent";

/** Headings the importer recognises, compared without case, spaces or punctuation. A CMPI number column is ignored on purpose: the system gives every child their own code. */
const headings: Record<Field, string[]> = {
  fullName: ["names", "name", "fullname", "childname"],
  dateOfBirth: ["dob", "dateofbirth", "birthdate"],
  birthYear: ["birthyear", "yearofbirth"],
  gender: ["gender", "sex"],
  fatherName: ["fathername", "father"],
  motherName: ["mothername", "mother"],
  siblings: ["siblings", "numberofsiblings"],
  familyInfo: ["familyinformation", "familyinfo"],
  className: ["schoolgrade", "grade", "class"],
  school: ["school", "schoolname"],
  location: ["location", "district", "village"],
  background: ["familybackground", "background", "story"],
  favoriteSubject: ["favoritesubject", "favouritesubject"],
  favoriteColour: ["favoritecolour", "favouritecolour", "favoritecolor"],
  favoriteFood: ["favoritefood", "favouritefood"],
  favoriteGame: ["favoritegame", "favouritegame"],
  dream: ["dream", "dreamjob", "ambition"],
  monthlyAmountUsd: ["monthlyamountusd", "monthlyamount", "amount"],
  consent: ["guardianconsentyesno", "guardianconsent", "consent"],
};

const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

function plain(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object" && "text" in value) return String(value.text).trim();
  if (typeof value === "object" && "result" in value) return plain(value.result as ExcelJS.CellValue);
  return String(value).trim().replace(/\s+/g, " ");
}

/** ALL CAPS in a sheet becomes normal capitals ("HAND BALL" → "Hand ball"); mixed case is left as typed. */
function sentence(value: string): string {
  if (!value || value !== value.toUpperCase()) return value;
  const lower = value.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function titleCase(value: string): string {
  if (!value || value !== value.toUpperCase()) return value;
  return value.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_m, lead: string, letter: string) => lead + letter.toUpperCase());
}

/** Staff sometimes note a circumstance in brackets after the name, e.g. "ISHIMWE ELINA(father died)". The note is not part of the name. */
const withoutNote = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim();

const isoDate = (year: number, month: number, day: number): string | null => {
  const date = new Date(Date.UTC(year, month - 1, day));
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? date.toISOString().slice(0, 10) : null;
};

/** Reads a date cell: a real Excel date, an Excel serial number, YYYY-MM-DD or day/month/year text. Null when it can't be understood. */
export function readDate(value: ExcelJS.CellValue): string | null {
  if (value instanceof Date) return isoDate(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate());
  if (typeof value === "number" && value > 20_000 && value < 80_000) {
    const date = new Date(Math.round((value - 25_569) * 86_400_000));
    return isoDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
  }
  const written = plain(value);
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(written);
  if (iso) return isoDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  const dayFirst = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/.exec(written);
  return dayFirst ? isoDate(Number(dayFirst[3]), Number(dayFirst[2]), Number(dayFirst[1])) : null;
}

const wholeNumber = (value: string): number | null => {
  const parsed = Number(value.replace(/[^\d]/g, ""));
  return value && Number.isFinite(parsed) ? parsed : null;
};

/** Finds the heading row (there may be blank rows above it) and maps each field to its column number. */
function findHeadings(sheet: ExcelJS.Worksheet): { headerRow: number; columns: Partial<Record<Field, number>> } | null {
  for (let number = 1; number <= Math.min(sheet.rowCount, 20); number += 1) {
    const columns: Partial<Record<Field, number>> = {};
    sheet.getRow(number).eachCell((cell, column) => {
      const key = normalise(plain(cell.value));
      for (const [field, names] of Object.entries(headings) as [Field, string[]][]) {
        if (!columns[field] && names.includes(key)) columns[field] = column;
      }
    });
    if (columns.fullName) return { headerRow: number, columns };
  }
  return null;
}

type Reader = (field: Field) => ExcelJS.CellValue;

function toStudent(read: Reader, rowNumber: number, warnings: ImportRowMessage[]): StudentInput {
  const field = (name: Field) => plain(read(name));
  const dob = readDate(read("dateOfBirth"));
  // A bare year in the DOB column ("2011") is a birth year, not a mistake.
  const yearOnly = /^\d{4}$/.test(field("dateOfBirth")) ? Number(field("dateOfBirth")) : null;
  if (field("dateOfBirth") && !dob && !yearOnly) warnings.push({ row: rowNumber, message: `Date of birth "${field("dateOfBirth")}" was not understood, so it was left empty.` });
  const year = yearOnly ?? wholeNumber(field("birthYear"));
  const gender = field("gender").charAt(0).toUpperCase();
  return {
    fullName: titleCase(withoutNote(field("fullName"))),
    school: field("school"),
    className: field("className").toUpperCase(),
    location: titleCase(field("location")),
    birthYear: dob ? Number(dob.slice(0, 4)) : year && year >= 1990 && year <= 2030 ? year : null,
    dateOfBirth: dob,
    gender: gender === "F" || gender === "M" ? gender : "",
    fatherName: titleCase(field("fatherName")),
    motherName: titleCase(field("motherName")),
    siblings: wholeNumber(field("siblings")),
    familyInfo: field("familyInfo"),
    favoriteSubject: sentence(field("favoriteSubject")),
    favoriteColour: sentence(field("favoriteColour")),
    favoriteFood: sentence(field("favoriteFood")),
    favoriteGame: sentence(field("favoriteGame")),
    dream: sentence(field("dream")),
    background: field("background"),
    monthlyAmountUsd: Number(field("monthlyAmountUsd").replace(/[^\d.]/g, "")) || 0,
    consent: /^(y|yes|yego|oui|ndiyo|1|true)$/i.test(field("consent")),
    published: false,
  };
}

export type ParsedWorkbook = {
  students: { row: number; input: StudentInput }[];
  errors: ImportRowMessage[];
  /** Rows that were imported but had something left out. */
  warnings: ImportRowMessage[];
};

/**
 * Reads the first sheet of an .xlsx file. Columns are found by their heading, so the template, the Ministry's own
 * register (heading on row 3, a CMPI number column) and extra columns all work. Rows without a name are skipped.
 */
export async function readStudentWorkbook(buffer: Buffer): Promise<ParsedWorkbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
  const sheet = workbook.worksheets[0];
  const result: ParsedWorkbook = { students: [], errors: [], warnings: [] };
  const found = sheet && findHeadings(sheet);
  if (!found) {
    result.errors.push({ row: 1, message: 'Could not find a "Names" column. Use the template, or keep your own heading row with a Names column.' });
    return result;
  }
  const { headerRow, columns } = found;
  for (let number = headerRow + 1; number <= sheet.rowCount; number += 1) {
    const row = sheet.getRow(number);
    const read: Reader = (field) => (columns[field] ? row.getCell(columns[field]).value : null);
    const filled = (Object.keys(columns) as Field[]).some((field) => plain(read(field)));
    if (!filled) continue;
    const input = toStudent(read, number, result.warnings);
    if (input.fullName.length < 2) result.errors.push({ row: number, message: "Missing the child's name." });
    else result.students.push({ row: number, input });
  }
  return result;
}

/** The template staff download, fill in and upload. */
export async function templateWorkbook(): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Children");
  sheet.addRow([...importColumns]);
  sheet.addRow(["Example Child", "2014-05-21", "F", "Example Father", "Example Mother", 3, "Lives with her mother; father passed away.", "P4", "Mathematics", "Blue", "Rice", "Football", "Teacher"]);
  sheet.getRow(1).font = { bold: true };
  sheet.columns.forEach((column) => (column.width = 22));
  sheet.getColumn(2).numFmt = "yyyy-mm-dd";
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
